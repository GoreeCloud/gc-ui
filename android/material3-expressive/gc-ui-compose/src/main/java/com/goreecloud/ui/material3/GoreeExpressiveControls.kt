package com.goreecloud.ui.material3

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

enum class GoreeButtonVariant { Primary, Tonal, Outline, Quiet, Destructive }

internal fun validateControlLabel(label: String) {
    require(label.isNotBlank()) { "A meaningful control label is required" }
}

@Composable
fun GoreeExpressiveButton(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: GoreeButtonVariant = GoreeButtonVariant.Primary,
    enabled: Boolean = true,
    busyLabel: String? = null,
    leadingIcon: (@Composable () -> Unit)? = null
) {
    validateControlLabel(label)
    busyLabel?.let(::validateControlLabel)
    val available = enabled && busyLabel == null
    val shape = RoundedCornerShape(50)
    val target = modifier.heightIn(min = 48.dp)
    val contents: @Composable RowScope.() -> Unit = {
        if (leadingIcon != null && busyLabel == null) {
            leadingIcon()
            Spacer(Modifier.width(8.dp))
        }
        Text(busyLabel ?: label)
    }
    when (variant) {
        GoreeButtonVariant.Primary -> Button(onClick, target, available, shape = shape, content = contents)
        GoreeButtonVariant.Tonal -> FilledTonalButton(onClick, target, available, shape = shape, content = contents)
        GoreeButtonVariant.Outline -> OutlinedButton(onClick, target, available, shape = shape, content = contents)
        GoreeButtonVariant.Quiet -> TextButton(onClick, target, available, shape = shape, content = contents)
        GoreeButtonVariant.Destructive -> Button(
            onClick, target, available, shape = shape,
            colors = ButtonDefaults.buttonColors(
                containerColor = GoreeCloudTheme.colors.negative,
                contentColor = GoreeCloudTheme.colors.onNegative
            ), content = contents
        )
    }
}

/** The icon slot is decorative; its own content description should be null. */
@Composable
fun GoreeExpressiveIconButton(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    icon: @Composable () -> Unit
) {
    validateControlLabel(label)
    FilledTonalIconButton(
        onClick = onClick,
        modifier = modifier.sizeIn(minWidth = 48.dp, minHeight = 48.dp)
            .semantics { contentDescription = label },
        enabled = enabled,
        content = icon
    )
}

data class GoreeSegment(val id: String, val label: String)

internal fun validateSegments(options: List<GoreeSegment>, selectedId: String) {
    require(options.size in 2..4)
    require(options.all { it.id.isNotBlank() && it.label.isNotBlank() })
    require(options.map { it.id }.distinct().size == options.size)
    require(options.any { it.id == selectedId })
}

/** For short labels in a bounded row; hosts should use a list for longer choices. */
@Composable
fun GoreeExpressiveSegments(
    options: List<GoreeSegment>,
    selectedId: String,
    onSelectionChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true
) {
    validateSegments(options, selectedId)
    SingleChoiceSegmentedButtonRow(modifier) {
        options.forEachIndexed { index, option ->
            SegmentedButton(
                selected = option.id == selectedId,
                onClick = { if (option.id != selectedId) onSelectionChange(option.id) },
                shape = SegmentedButtonDefaults.itemShape(index, options.size),
                modifier = Modifier.heightIn(min = 48.dp),
                enabled = enabled,
                label = { Text(option.label) }
            )
        }
    }
}

/** A single labeled switch target, with no nested competing click action. */
@Composable
fun GoreeExpressiveSwitch(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true
) {
    validateControlLabel(label)
    Row(
        modifier.fillMaxWidth().heightIn(min = 48.dp)
            .toggleable(checked, enabled = enabled, role = Role.Switch, onValueChange = onCheckedChange)
            .padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, Modifier.weight(1f).padding(end = 12.dp))
        Switch(checked = checked, onCheckedChange = null, enabled = enabled)
    }
}

internal fun validateSlider(value: Float, range: ClosedFloatingPointRange<Float>, steps: Int) {
    require(range.start.isFinite() && range.endInclusive.isFinite() && range.start < range.endInclusive)
    require(value.isFinite() && value in range)
    require(steps >= 0)
}

/** Host owns the value, localized value formatting and any persistence. */
@Composable
fun GoreeExpressiveSlider(
    label: String,
    value: Float,
    onValueChange: (Float) -> Unit,
    modifier: Modifier = Modifier,
    valueRange: ClosedFloatingPointRange<Float> = 0f..1f,
    steps: Int = 0,
    enabled: Boolean = true,
    onValueChangeFinished: (() -> Unit)? = null
) {
    validateControlLabel(label)
    validateSlider(value, valueRange, steps)
    val sliderState = remember(valueRange.start, valueRange.endInclusive, steps) {
        SliderState(value, steps, valueRange)
    }
    // Mirror the controlled Material overload: host remains source of truth.
    sliderState.value = value
    Column(modifier) {
        Text(label, style = MaterialTheme.typography.labelLarge)
        Slider(
            state = sliderState,
            onValueChange = onValueChange,
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
                .semantics { contentDescription = label },
            enabled = enabled,
            onValueChangeFinished = onValueChangeFinished
        )
    }
}
