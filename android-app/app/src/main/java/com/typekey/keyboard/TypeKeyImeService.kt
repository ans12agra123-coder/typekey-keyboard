package com.typekey.keyboard

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.LayerDrawable
import android.inputmethodservice.InputMethodService
import android.media.AudioAttributes
import android.media.SoundPool
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.PopupWindow
import android.widget.TextView

class TypeKeyImeService : InputMethodService() {

    private enum class Layer { LETTERS, SYMBOLS, EMOJI }

    private var currentTheme: TypeKeyTheme = TypeKeyThemes.ALL.first()
    private var activeLayer = Layer.LETTERS
    private var shiftState = 1 // 0 = off, 1 = once, 2 = caps
    private var lastShiftTapMs = 0L

    private var soundPool: SoundPool? = null
    private var sndClick = 0
    private var sndSpace = 0
    private var sndBack = 0
    private var sndEnter = 0

    private var rootContainer: FrameLayout? = null
    private var symbolPopup: PopupWindow? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var backspaceRunnable: Runnable? = null

    private val numRow = listOf("1", "2", "3", "4", "5", "6", "7", "8", "9", "0")
    private val letterRows = listOf(
        listOf("q", "w", "e", "r", "t", "y", "u", "i", "o", "p"),
        listOf("a", "s", "d", "f", "g", "h", "j", "k", "l"),
        listOf("z", "x", "c", "v", "b", "n", "m")
    )
    private val symbolRows = listOf(
        listOf("-", "/", ":", ";", "(", ")", "₹", "&", "@", "\""),
        listOf("[", "]", "{", "}", "#", "%", "^", "*", "+", "="),
        listOf("_", "\\", "|", "~", "<", ">", "?")
    )
    private val emojiRows = listOf(
        listOf("😊", "❤️", "✨", "🙏", "🔥", "😂", "🥰", "🎉", "👏", "💯"),
        listOf("☕", "📝", "💌", "🌸", "🌙", "⭐", "🎵", "📌", "💡"),
        listOf("👍", "😍", "🤝", "🌈", "🕊️", "📖", "⌛")
    )

    private val longPressMap: Map<String, List<String>> = mapOf(
        "1" to listOf("!", "¹", "½"),
        "2" to listOf("@", "²", "⅔"),
        "3" to listOf("#", "³", "⅓"),
        "4" to listOf("$", "₹", "€", "£"),
        "5" to listOf("%", "‰"),
        "6" to listOf("^", "°"),
        "7" to listOf("&", "§"),
        "8" to listOf("*", "×", "•"),
        "9" to listOf("(", "[", "{"),
        "0" to listOf(")", "]", "}"),
        "q" to listOf("@", "%"),
        "w" to listOf("#", "₩"),
        "e" to listOf("€", "£", "="),
        "r" to listOf("&", "®"),
        "t" to listOf("*", "™", "+"),
        "y" to listOf("-", "_", "¥"),
        "u" to listOf("+", "±"),
        "i" to listOf("(", "["),
        "o" to listOf(")", "]"),
        "p" to listOf("/", "\\"),
        "a" to listOf("!", "@", "&"),
        "s" to listOf("$", "₹", "§"),
        "d" to listOf(":", ";"),
        "f" to listOf(";", ":"),
        "g" to listOf("\"", "“", "”"),
        "h" to listOf("'", "‘", "’"),
        "j" to listOf("?", "¿"),
        "k" to listOf(",", ";"),
        "l" to listOf(".", "…"),
        "z" to listOf("_", "-"),
        "x" to listOf("=", "≠", "×"),
        "c" to listOf("%", "©", "¢"),
        "v" to listOf("^", "|"),
        "b" to listOf("~", "`"),
        "n" to listOf("<", "≤"),
        "m" to listOf(">", "≥"),
        "." to listOf(",", "?", "!", "…")
    )

    private val letterLabels = mutableListOf<Pair<String, TextView>>()

    override fun onCreate() {
        super.onCreate()
        val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        soundPool = SoundPool.Builder()
            .setMaxStreams(6)
            .setAudioAttributes(attrs)
            .build()
        soundPool?.let { sp ->
            sndClick = sp.load(this, R.raw.key_click, 1)
            sndSpace = sp.load(this, R.raw.key_space, 1)
            sndBack = sp.load(this, R.raw.key_back, 1)
            sndEnter = sp.load(this, R.raw.key_enter, 1)
        }
    }

    override fun onDestroy() {
        dismissPopup()
        stopBackspaceRepeat()
        soundPool?.release()
        soundPool = null
        super.onDestroy()
    }

    override fun onCreateInputView(): View {
        val frame = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
        }
        rootContainer = frame
        rebuildKeyboard()
        return frame
    }

    override fun onStartInputView(info: EditorInfo?, restarting: Boolean) {
        super.onStartInputView(info, restarting)
        val savedId = TypeKeyPrefs.getThemeId(this)
        if (savedId != currentTheme.id || rootContainer?.childCount == 0) {
            currentTheme = TypeKeyThemes.byId(savedId)
            rebuildKeyboard()
        }
    }

    override fun onFinishInputView(finishingInput: Boolean) {
        dismissPopup()
        stopBackspaceRepeat()
        super.onFinishInputView(finishingInput)
    }

    private fun rebuildKeyboard() {
        val host = rootContainer ?: return
        host.removeAllViews()
        letterLabels.clear()
        currentTheme = TypeKeyThemes.byId(TypeKeyPrefs.getThemeId(this))

        val t = currentTheme
        val chassis = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(5), dp(8), dp(5), dp(12))
            background = GradientDrawable(
                GradientDrawable.Orientation.TOP_BOTTOM,
                intArrayOf(t.c(t.chassisTop), t.c(t.chassisBottom))
            ).apply {
                setStroke(dp(1), t.c(t.chassisBorder))
            }
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
        }

        // Top platen roller + paper + ruler strip
        chassis.addView(buildPlatenBar(t))

        // Dedicated top number row: 1–0
        chassis.addView(buildKeyRow(numRow, isLetter = false, isNumberRow = true, hPadDp = 0))

        val rows = when (activeLayer) {
            Layer.LETTERS -> letterRows
            Layer.SYMBOLS -> symbolRows
            Layer.EMOJI -> emojiRows
        }

        chassis.addView(buildKeyRow(rows[0], isLetter = activeLayer == Layer.LETTERS, isNumberRow = false, hPadDp = 0))
        chassis.addView(
            buildKeyRow(
                rows[1],
                isLetter = activeLayer == Layer.LETTERS,
                isNumberRow = false,
                hPadDp = if (activeLayer == Layer.SYMBOLS) 0 else 15
            )
        )
        chassis.addView(buildThirdRow(rows[2]))
        chassis.addView(buildBottomRow())

        host.addView(chassis)
    }

    private fun buildPlatenBar(t: TypeKeyTheme): View {
        val bar = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(26)
            ).apply { setMargins(dp(2), 0, dp(2), dp(6)) }
            background = GradientDrawable(
                GradientDrawable.Orientation.TOP_BOTTOM,
                intArrayOf(Color.parseColor("#3B3F3D"), Color.parseColor("#131615"), Color.parseColor("#2A2E2C"))
            ).apply { cornerRadius = dp(7).toFloat() }
        }

        // Paper strip wrapped on roller
        val paper = View(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(18),
                Gravity.TOP
            ).apply { setMargins(dp(64), 0, dp(42), 0) }
            background = GradientDrawable(
                GradientDrawable.Orientation.TOP_BOTTOM,
                intArrayOf(Color.parseColor("#FCF6E9"), Color.parseColor("#E8DAC0"))
            )
        }
        bar.addView(paper)

        // Metallic paper bail rod
        val bail = View(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(3),
                Gravity.CENTER_VERTICAL
            ).apply { setMargins(dp(8), -dp(3), dp(8), 0) }
            background = GradientDrawable().apply {
                setColor(t.c(t.rollerMetal))
                cornerRadius = dp(2).toFloat()
            }
        }
        bar.addView(bail)

        // Knurled metal roller wheel
        val wheel = View(this).apply {
            layoutParams = FrameLayout.LayoutParams(dp(11), dp(12), Gravity.CENTER_VERTICAL or Gravity.START).apply {
                setMargins(dp(96), -dp(3), 0, 0)
            }
            background = GradientDrawable().apply {
                setColor(t.c(t.rollerMetal))
                setStroke(dp(1), Color.parseColor("#555555"))
                cornerRadius = dp(2).toFloat()
            }
        }
        bar.addView(wheel)

        // Bottom white ruler strip with tiny red margin indicator
        val ruler = FrameLayout(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(6),
                Gravity.BOTTOM
            )
            background = GradientDrawable().apply { setColor(Color.parseColor("#E8E3D9")) }
        }
        val pointer = View(this).apply {
            layoutParams = FrameLayout.LayoutParams(dp(6), dp(5), Gravity.CENTER_HORIZONTAL or Gravity.BOTTOM)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#C92F26"))
                cornerRadius = dp(2).toFloat()
            }
        }
        ruler.addView(pointer)
        bar.addView(ruler)

        return bar
    }

    private fun buildKeyRow(
        keys: List<String>,
        isLetter: Boolean,
        isNumberRow: Boolean,
        hPadDp: Int
    ): LinearLayout {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(dp(hPadDp), dp(2), dp(hPadDp), dp(3))
        }
        keys.forEach { raw ->
            row.addView(makeCircularKey(raw, isLetter, isNumberRow))
        }
        return row
    }

    private fun buildThirdRow(middleKeys: List<String>): LinearLayout {
        val t = currentTheme
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, dp(2), 0, dp(3))
        }

        // Shift button
        val shiftLabel = when (shiftState) {
            2 -> "⇪"
            1 -> "⇧"
            else -> "⇧"
        }
        row.addView(
            makePillActionKey(
                label = shiftLabel,
                bgTop = t.modTop,
                bgBottom = t.modBottom,
                textHex = t.modText,
                weight = 1.38f,
                heightDp = 36
            ) {
                playSound(sndClick)
                vibrate(10)
                val now = System.currentTimeMillis()
                shiftState = if (now - lastShiftTapMs < 320) {
                    if (shiftState == 2) 0 else 2
                } else {
                    if (shiftState == 0) 1 else 0
                }
                lastShiftTapMs = now
                refreshLetterCaps()
            }
        )

        middleKeys.forEach { raw ->
            row.addView(makeCircularKey(raw, isLetter = activeLayer == Layer.LETTERS, isNumberRow = false))
        }

        // Backspace with hold-to-repeat
        row.addView(makeBackspaceKey(t))
        return row
    }

    private fun buildBottomRow(): LinearLayout {
        val t = currentTheme
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, dp(3), 0, dp(2))
        }

        row.addView(
            makePillActionKey(
                label = if (activeLayer == Layer.LETTERS) "#+=" else "ABC",
                bgTop = t.modTop,
                bgBottom = t.modBottom,
                textHex = t.modText,
                weight = 1.45f,
                heightDp = 42
            ) {
                playSound(sndClick)
                vibrate(10)
                activeLayer = if (activeLayer == Layer.LETTERS) Layer.SYMBOLS else Layer.LETTERS
                rebuildKeyboard()
            }
        )

        row.addView(
            makePillActionKey(
                label = "☺",
                bgTop = t.keyTop,
                bgBottom = t.keyBottom,
                textHex = t.keyText,
                weight = 1.05f,
                heightDp = 42
            ) {
                playSound(sndClick)
                vibrate(10)
                activeLayer = if (activeLayer == Layer.EMOJI) Layer.LETTERS else Layer.EMOJI
                rebuildKeyboard()
            }
        )

        row.addView(
            makePillActionKey(
                label = t.name,
                bgTop = t.keyTop,
                bgBottom = t.keyBottom,
                textHex = t.keyText,
                weight = 4.2f,
                heightDp = 42,
                textSizeSp = 11f
            ) {
                playSound(sndSpace)
                vibrate(8)
                currentInputConnection?.commitText(" ", 1)
            }
        )

        row.addView(makeCircularKey(".", isLetter = false, isNumberRow = false, sizeDp = 40))

        row.addView(
            makePillActionKey(
                label = "↵",
                bgTop = t.enterTop,
                bgBottom = t.enterBottom,
                textHex = t.enterText,
                weight = 1.75f,
                heightDp = 42,
                textSizeSp = 18f
            ) {
                playSound(sndEnter)
                vibrate(14)
                performEnterAction()
            }
        )

        return row
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun makeCircularKey(
        raw: String,
        isLetter: Boolean,
        isNumberRow: Boolean,
        sizeDp: Int = 35
    ): View {
        val t = currentTheme
        val hint = if (activeLayer != Layer.EMOJI || isNumberRow) longPressMap[raw]?.firstOrNull() else null
        val display = if (isLetter && shiftState != 0) raw.uppercase() else raw

        val container = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(0, dp(sizeDp), 1f).apply {
                setMargins(dp(1.5f), dp(1), dp(1.5f), dp(1))
            }
            background = roundKeyDrawable(t.keyTop, t.keyBottom, t.keySkirt, t.keyBorder, pressed = false)
        }

        if (hint != null) {
            val hintTv = TextView(this).apply {
                text = hint
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 7.5f)
                setTextColor(t.c(t.keyText))
                alpha = 0.55f
                typeface = Typeface.DEFAULT_BOLD
                gravity = Gravity.CENTER
                layoutParams = FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    Gravity.TOP or Gravity.CENTER_HORIZONTAL
                ).apply { topMargin = dp(2) }
            }
            container.addView(hintTv)
        }

        val labelTv = TextView(this).apply {
            text = display
            setTextSize(
                TypedValue.COMPLEX_UNIT_SP,
                if (activeLayer == Layer.EMOJI && !isNumberRow) 15f else 13.5f
            )
            setTextColor(t.c(t.keyText))
            typeface = if (t.useSerif) Typeface.SERIF else Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            ).apply {
                if (hint != null) topMargin = dp(5)
            }
        }
        container.addView(labelTv)
        if (isLetter) letterLabels.add(raw to labelTv)

        val options = longPressMap[raw].orEmpty()
        var longPressed = false
        val longPressTask = Runnable {
            if (options.isNotEmpty()) {
                longPressed = true
                vibrate(18)
                playSound(sndClick)
                showSymbolPicker(container, options)
            }
        }

        container.setOnTouchListener { v, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    longPressed = false
                    v.background = roundKeyDrawable(t.keyTop, t.keyBottom, t.keySkirt, t.keyBorder, pressed = true)
                    v.translationY = dp(2).toFloat()
                    vibrate(6)
                    if (options.isNotEmpty()) {
                        mainHandler.postDelayed(longPressTask, 320)
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    mainHandler.removeCallbacks(longPressTask)
                    v.background = roundKeyDrawable(t.keyTop, t.keyBottom, t.keySkirt, t.keyBorder, pressed = false)
                    v.translationY = 0f
                    if (!longPressed) {
                        playSound(sndClick)
                        val out = if (isLetter && shiftState != 0) raw.uppercase() else raw
                        currentInputConnection?.commitText(out, 1)
                        if (isLetter && shiftState == 1) {
                            shiftState = 0
                            refreshLetterCaps()
                        }
                    }
                    true
                }
                MotionEvent.ACTION_CANCEL -> {
                    mainHandler.removeCallbacks(longPressTask)
                    v.background = roundKeyDrawable(t.keyTop, t.keyBottom, t.keySkirt, t.keyBorder, pressed = false)
                    v.translationY = 0f
                    true
                }
                else -> false
            }
        }

        return container
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun makePillActionKey(
        label: String,
        bgTop: String,
        bgBottom: String,
        textHex: String,
        weight: Float,
        heightDp: Int,
        textSizeSp: Float = 13f,
        onTap: () -> Unit
    ): TextView {
        val t = currentTheme
        val tv = TextView(this).apply {
            text = label
            setTextSize(TypedValue.COMPLEX_UNIT_SP, textSizeSp)
            setTextColor(t.c(textHex))
            typeface = if (t.useSerif && label.length > 2) Typeface.SERIF else Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            isSingleLine = true
            background = roundKeyDrawable(bgTop, bgBottom, t.keySkirt, t.chassisBorder, pressed = false)
            layoutParams = LinearLayout.LayoutParams(0, dp(heightDp), weight).apply {
                setMargins(dp(2), dp(1), dp(2), dp(1))
            }
        }

        tv.setOnTouchListener { v, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    v.background = roundKeyDrawable(bgTop, bgBottom, t.keySkirt, t.chassisBorder, pressed = true)
                    v.translationY = dp(2).toFloat()
                    onTap()
                    true
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    v.background = roundKeyDrawable(bgTop, bgBottom, t.keySkirt, t.chassisBorder, pressed = false)
                    v.translationY = 0f
                    true
                }
                else -> false
            }
        }
        return tv
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun makeBackspaceKey(t: TypeKeyTheme): TextView {
        val tv = TextView(this).apply {
            text = "⌫"
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            setTextColor(t.c(t.backText))
            gravity = Gravity.CENTER
            background = roundKeyDrawable(t.backTop, t.backBottom, "#400A06", t.chassisBorder, pressed = false)
            layoutParams = LinearLayout.LayoutParams(0, dp(36), 1.38f).apply {
                setMargins(dp(2), dp(1), dp(2), dp(1))
            }
        }

        tv.setOnTouchListener { v, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    v.background = roundKeyDrawable(t.backTop, t.backBottom, "#400A06", t.chassisBorder, pressed = true)
                    v.translationY = dp(2).toFloat()
                    playSound(sndBack)
                    vibrate(8)
                    currentInputConnection?.deleteSurroundingText(1, 0)
                    startBackspaceRepeat()
                    true
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    stopBackspaceRepeat()
                    v.background = roundKeyDrawable(t.backTop, t.backBottom, "#400A06", t.chassisBorder, pressed = false)
                    v.translationY = 0f
                    true
                }
                else -> false
            }
        }
        return tv
    }

    private fun startBackspaceRepeat() {
        stopBackspaceRepeat()
        val task = object : Runnable {
            override fun run() {
                playSound(sndBack)
                currentInputConnection?.deleteSurroundingText(1, 0)
                mainHandler.postDelayed(this, 65)
            }
        }
        backspaceRunnable = task
        mainHandler.postDelayed(task, 380)
    }

    private fun stopBackspaceRepeat() {
        backspaceRunnable?.let { mainHandler.removeCallbacks(it) }
        backspaceRunnable = null
    }

    private fun showSymbolPicker(anchor: View, options: List<String>) {
        dismissPopup()
        val t = currentTheme
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(6), dp(4), dp(6), dp(4))
            background = GradientDrawable().apply {
                cornerRadius = dp(999).toFloat()
                setColor(t.c(t.keyTop))
                setStroke(dp(1), t.c(t.keyBorder))
            }
            elevation = dp(10).toFloat()
        }

        options.forEach { sym ->
            val chip = TextView(this).apply {
                text = sym
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
                setTextColor(t.c(t.keyText))
                typeface = Typeface.DEFAULT_BOLD
                gravity = Gravity.CENTER
                layoutParams = LinearLayout.LayoutParams(dp(38), dp(36)).apply {
                    setMargins(dp(2), 0, dp(2), 0)
                }
                setOnClickListener {
                    playSound(sndClick)
                    vibrate(8)
                    currentInputConnection?.commitText(sym, 1)
                    dismissPopup()
                }
            }
            bar.addView(chip)
        }

        bar.measure(View.MeasureSpec.UNSPECIFIED, View.MeasureSpec.UNSPECIFIED)
        val pw = PopupWindow(bar, bar.measuredWidth, bar.measuredHeight, true).apply {
            isOutsideTouchable = true
        }
        symbolPopup = pw
        pw.showAsDropDown(anchor, -(bar.measuredWidth / 2 - anchor.width / 2), -anchor.height - bar.measuredHeight - dp(6))
    }

    private fun dismissPopup() {
        symbolPopup?.dismiss()
        symbolPopup = null
    }

    private fun performEnterAction() {
        val info = currentInputEditorInfo
        val ic = currentInputConnection ?: return
        val imeOpts = info?.imeOptions ?: 0
        val actionId = imeOpts and EditorInfo.IME_MASK_ACTION
        if (actionId != EditorInfo.IME_ACTION_NONE &&
            actionId != EditorInfo.IME_ACTION_UNSPECIFIED &&
            (imeOpts and EditorInfo.IME_FLAG_NO_ENTER_ACTION) == 0
        ) {
            ic.performEditorAction(actionId)
        } else {
            ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ENTER))
            ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ENTER))
        }
    }

    private fun refreshLetterCaps() {
        letterLabels.forEach { (raw, tv) ->
            tv.text = if (shiftState != 0) raw.uppercase() else raw
        }
    }

    private fun roundKeyDrawable(
        topHex: String,
        bottomHex: String,
        skirtHex: String,
        borderHex: String,
        pressed: Boolean
    ): LayerDrawable {
        val skirt = GradientDrawable().apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = dp(999).toFloat()
            setColor(Color.parseColor(skirtHex))
        }
        val face = GradientDrawable(
            GradientDrawable.Orientation.TOP_BOTTOM,
            intArrayOf(Color.parseColor(topHex), Color.parseColor(bottomHex))
        ).apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = dp(999).toFloat()
            setStroke(dp(1), Color.parseColor(borderHex))
        }
        return LayerDrawable(arrayOf(skirt, face)).apply {
            setLayerInset(1, 0, 0, 0, if (pressed) dp(1) else dp(3))
        }
    }

    private fun playSound(soundId: Int) {
        if (!TypeKeyPrefs.isSoundOn(this)) return
        if (soundId == sndEnter && !TypeKeyPrefs.isBellOn(this)) {
            soundPool?.play(sndSpace, 0.85f, 0.85f, 1, 0, 1f)
            return
        }
        if (soundId != 0) {
            val pitch = if (soundId == sndClick) 0.94f + (Math.random() * 0.12).toFloat() else 1f
            soundPool?.play(soundId, 0.9f, 0.9f, 1, 0, pitch)
        }
    }

    private fun vibrate(ms: Long) {
        if (!TypeKeyPrefs.isHapticOn(this)) return
        val v = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                v.vibrate(ms)
            }
        } catch (_: Exception) {
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()
    private fun dp(value: Float): Int = (value * resources.displayMetrics.density).toInt()
}
