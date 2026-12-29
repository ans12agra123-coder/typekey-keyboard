package com.typekey.keyboard

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView

class MainActivity : Activity() {

    private lateinit var enableSubTv: TextView
    private lateinit var themeGrid: LinearLayout
    private var selectedThemeId = "retro-mint"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        selectedThemeId = TypeKeyPrefs.getThemeId(this)
        setContentView(buildContent())
    }

    override fun onResume() {
        super.onResume()
        enableSubTv.text = if (isTypeKeyEnabled()) {
            "Enabled — tap to manage in settings"
        } else {
            "Turn on TypeKey in Available on-screen keyboard"
        }
    }

    private fun isTypeKeyEnabled(): Boolean {
        val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager ?: return false
        return imm.enabledInputMethodList.any { it.packageName == packageName }
    }

    private fun buildContent(): View {
        val scroll = ScrollView(this).apply {
            setBackgroundColor(Color.parseColor("#EEF2EE"))
        }

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(28), dp(18), dp(36))
        }

        // Title
        val title = TextView(this).apply {
            text = "TypeKey"
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 30f)
            typeface = Typeface.SERIF
            setTextColor(Color.parseColor("#192B24"))
        }
        val subtitle = TextView(this).apply {
            text = "Vintage typewriter keyboard for WhatsApp, Instagram & all apps"
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f)
            setTextColor(Color.parseColor("#53685E"))
            setPadding(0, dp(4), 0, dp(20))
        }
        root.addView(title)
        root.addView(subtitle)

        // Keyboard Setup Card (mirrors RetroKeys setup flow)
        root.addView(sectionHeader("Keyboard setup"))
        val setupCard = cardContainer()

        val enableRow = actionRow(
            label = "Enable TypeKey",
            sub = "Check status…"
        ) {
            startActivity(Intent(Settings.ACTION_INPUT_METHOD_SETTINGS))
        }
        enableSubTv = enableRow.second
        setupCard.addView(enableRow.first)
        setupCard.addView(divider())

        val chooseRow = actionRow(
            label = "Choose keyboard",
            sub = "Select TypeKey to start typing"
        ) {
            val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager
            imm?.showInputMethodPicker()
        }
        setupCard.addView(chooseRow.first)
        root.addView(setupCard)

        // Live test box
        root.addView(sectionHeader("Try TypeKey here"))
        val testBox = EditText(this).apply {
            hint = "Tap here to test circular keys & sound…"
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            setTextColor(Color.parseColor("#192B24"))
            setHintTextColor(Color.parseColor("#7E8C85"))
            setPadding(dp(16), dp(14), dp(16), dp(14))
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = dp(16).toFloat()
                setStroke(dp(1), Color.parseColor("#DCE2DE"))
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(18) }
        }
        root.addView(testBox)

        // Sound & Feel
        root.addView(sectionHeader("Sound & feel"))
        val soundCard = cardContainer()
        soundCard.addView(
            toggleRow("Mechanical key sound", TypeKeyPrefs.isSoundOn(this)) {
                TypeKeyPrefs.setSoundOn(this, it)
            }
        )
        soundCard.addView(divider())
        soundCard.addView(
            toggleRow("Carriage bell on Return", TypeKeyPrefs.isBellOn(this)) {
                TypeKeyPrefs.setBellOn(this, it)
            }
        )
        soundCard.addView(divider())
        soundCard.addView(
            toggleRow("Vibration feedback", TypeKeyPrefs.isHapticOn(this)) {
                TypeKeyPrefs.setHapticOn(this, it)
            }
        )
        root.addView(soundCard)

        // 16 Theme Selector Grid
        root.addView(sectionHeader("Themes (${TypeKeyThemes.ALL.size})"))
        themeGrid = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        rebuildThemeGrid()
        root.addView(themeGrid)

        scroll.addView(root)
        return scroll
    }

    private fun rebuildThemeGrid() {
        themeGrid.removeAllViews()
        val pairs = TypeKeyThemes.ALL.chunked(2)
        pairs.forEach { rowItems ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                ).apply { bottomMargin = dp(10) }
            }
            rowItems.forEachIndexed { idx, theme ->
                val isSelected = theme.id == selectedThemeId
                val card = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                    setPadding(dp(10), dp(10), dp(10), dp(12))
                    background = GradientDrawable().apply {
                        setColor(Color.WHITE)
                        cornerRadius = dp(16).toFloat()
                        setStroke(
                            if (isSelected) dp(2.5f) else dp(1),
                            if (isSelected) theme.c(theme.enterBottom) else Color.parseColor("#DCE2DE")
                        )
                    }
                    layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                        if (idx == 0) rightMargin = dp(5) else leftMargin = dp(5)
                    }
                    setOnClickListener {
                        selectedThemeId = theme.id
                        TypeKeyPrefs.setThemeId(this@MainActivity, theme.id)
                        rebuildThemeGrid()
                    }
                }

                // Miniature chassis preview with round keys
                val miniChassis = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                    setPadding(dp(6), dp(6), dp(6), dp(6))
                    background = GradientDrawable(
                        GradientDrawable.Orientation.TOP_BOTTOM,
                        intArrayOf(theme.c(theme.chassisTop), theme.c(theme.chassisBottom))
                    ).apply { cornerRadius = dp(10).toFloat() }
                }
                val roller = View(this).apply {
                    layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(8)).apply {
                        bottomMargin = dp(4)
                    }
                    background = GradientDrawable().apply {
                        setColor(Color.parseColor("#232625"))
                        cornerRadius = dp(3).toFloat()
                    }
                }
                miniChassis.addView(roller)

                val miniRow = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    gravity = Gravity.CENTER
                }
                listOf("Q", "W", "E", "R", "T", "Y").forEach { letter ->
                    val cap = TextView(this).apply {
                        text = letter
                        setTextSize(TypedValue.COMPLEX_UNIT_SP, 8f)
                        setTextColor(theme.c(theme.keyText))
                        typeface = if (theme.useSerif) Typeface.SERIF else Typeface.DEFAULT_BOLD
                        gravity = Gravity.CENTER
                        background = GradientDrawable().apply {
                            cornerRadius = dp(999).toFloat()
                            setColor(theme.c(theme.keyTop))
                        }
                        layoutParams = LinearLayout.LayoutParams(dp(18), dp(18)).apply {
                            setMargins(dp(1.5f), 0, dp(1.5f), 0)
                        }
                    }
                    miniRow.addView(cap)
                }
                miniChassis.addView(miniRow)
                card.addView(miniChassis)

                val nameTv = TextView(this).apply {
                    text = if (isSelected) "✓ ${theme.name}" else theme.name
                    setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f)
                    typeface = Typeface.DEFAULT_BOLD
                    setTextColor(Color.parseColor("#192B24"))
                    setPadding(dp(2), dp(8), dp(2), 0)
                }
                card.addView(nameTv)
                row.addView(card)
            }
            if (rowItems.size == 1) {
                row.addView(View(this).apply { layoutParams = LinearLayout.LayoutParams(0, 0, 1f) })
            }
            themeGrid.addView(row)
        }
    }

    private fun sectionHeader(text: String): TextView = TextView(this).apply {
        this.text = text
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
        typeface = Typeface.DEFAULT_BOLD
        setTextColor(Color.parseColor("#53685E"))
        setPadding(dp(4), dp(8), 0, dp(8))
    }

    private fun cardContainer(): LinearLayout = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        background = GradientDrawable().apply {
            setColor(Color.WHITE)
            cornerRadius = dp(18).toFloat()
            setStroke(dp(1), Color.parseColor("#DCE2DE"))
        }
        layoutParams = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(16) }
    }

    private fun divider(): View = View(this).apply {
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)).apply {
            setMargins(dp(16), 0, dp(16), 0)
        }
        setBackgroundColor(Color.parseColor("#EDF0EE"))
    }

    private fun actionRow(label: String, sub: String, onClick: () -> Unit): Pair<View, TextView> {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(16), dp(14), dp(16), dp(14))
            setOnClickListener { onClick() }
        }
        val textCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        val lTv = TextView(this).apply {
            text = label
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15.5f)
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.parseColor("#192B24"))
        }
        val sTv = TextView(this).apply {
            text = sub
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f)
            setTextColor(Color.parseColor("#53685E"))
            setPadding(0, dp(2), 0, 0)
        }
        textCol.addView(lTv)
        textCol.addView(sTv)
        row.addView(textCol)

        val arrow = TextView(this).apply {
            text = "›"
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f)
            setTextColor(Color.parseColor("#7D8E86"))
        }
        row.addView(arrow)
        return row to sTv
    }

    private fun toggleRow(label: String, initial: Boolean, onChange: (Boolean) -> Unit): View {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(16), dp(12), dp(16), dp(12))
        }
        val tv = TextView(this).apply {
            text = label
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            setTextColor(Color.parseColor("#192B24"))
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        val sw = Switch(this).apply {
            isChecked = initial
            setOnCheckedChangeListener { _, checked -> onChange(checked) }
        }
        row.addView(tv)
        row.addView(sw)
        return row
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()
    private fun dp(value: Float): Int = (value * resources.displayMetrics.density).toInt()
}
