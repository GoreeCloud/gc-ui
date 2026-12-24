package com.goreecloud.ui.material3

import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp

data class GoreeMenuAction(
    val id: String,
    val label: String,
    val description: String? = null,
    val enabled: Boolean = true,
    val destructive: Boolean = false,
    val icon: (@Composable () -> Unit)? = null
)

internal fun validateMenuActions(actions: List<GoreeMenuAction>) {
    require(actions.all { it.id.isNotBlank() && it.label.isNotBlank() })
    require(actions.map { it.id }.distinct().size == actions.size)
}

internal fun filterMenuActions(actions: List<GoreeMenuAction>, query: String): List<GoreeMenuAction> {
    val terms = query.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
    return actions.filter { action ->
        terms.all { term ->
            action.label.contains(term, ignoreCase = true) ||
                action.description.orEmpty().contains(term, ignoreCase = true)
        }
    }
}

/** Anchor and expansion state are owned by the host. */
@Composable
fun GoreeExpressiveMenu(
    expanded: Boolean,
    actions: List<GoreeMenuAction>,
    onDismiss: () -> Unit,
    onAction: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    validateMenuActions(actions)
    val glass = windowGlass()
    DropdownMenu(
        expanded = expanded, onDismissRequest = onDismiss, modifier = (glass?.menu ?: Modifier).then(modifier),
        shape = RoundedCornerShape(18.dp),
        containerColor = if (glass == null) MenuDefaults.containerColor else Color.Transparent,
        border = glass?.rim
    ) {
        actions.forEach { action ->
            DropdownMenuItem(
                text = {
                    Text(
                        action.label,
                        color = if (action.destructive && action.enabled)
                            MaterialTheme.colorScheme.error else LocalContentColor.current
                    )
                },
                onClick = { if (action.enabled) { onDismiss(); onAction(action.id) } },
                enabled = action.enabled,
                leadingIcon = action.icon,
                modifier = Modifier.heightIn(min = 48.dp)
            )
        }
    }
}

/** Local command list; host controls query, navigation and execution. */
@Composable
fun GoreeCommandPalette(
    query: String,
    onQueryChange: (String) -> Unit,
    actions: List<GoreeMenuAction>,
    onAction: (String) -> Unit,
    searchLabel: String,
    emptyLabel: String,
    modifier: Modifier = Modifier
) {
    validateMenuActions(actions)
    require(searchLabel.isNotBlank() && emptyLabel.isNotBlank())
    val visible = filterMenuActions(actions, query)
    Column(modifier, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(
            value = query, onValueChange = onQueryChange,
            label = { Text(searchLabel) },
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
            singleLine = true, shape = RoundedCornerShape(26.dp)
        )
        if (visible.isEmpty()) {
            Text(emptyLabel, Modifier.padding(16.dp))
        } else {
            LazyColumn(Modifier.fillMaxWidth().heightIn(max = 360.dp)) {
                itemsIndexed(visible, key = { _, action -> action.id }) { index, action ->
                    ListItem(
                        enabled = action.enabled,
                        supportingContent = action.description?.let { description -> { Text(description) } },
                        leadingContent = action.icon,
                        modifier = Modifier.heightIn(min = 48.dp)
                            .clickable(enabled = action.enabled, role = Role.Button) {
                                onAction(action.id)
                            },
                        colors = ListItemDefaults.colors(
                            containerColor = Color.Transparent,
                            disabledContainerColor = Color.Transparent,
                            contentColor = if (action.destructive) MaterialTheme.colorScheme.error
                                else MaterialTheme.colorScheme.onSurface
                        )
                    ) { Text(action.label) }
                    if (index < visible.lastIndex) HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                }
            }
        }
    }
}

/**
 * A short question or notice. The host controls whether it is present, and closes it in [onDismiss] and [onConfirm].
 * Set [destructive] when confirming deletes or loses something. Forms and long text belong on a page.
 */
@Composable
fun GoreeExpressiveDialog(
    title: String,
    confirmLabel: String,
    onConfirm: () -> Unit,
    dismissLabel: String,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
    destructive: Boolean = false,
    icon: (@Composable () -> Unit)? = null,
    text: @Composable () -> Unit
) {
    require(title.isNotBlank() && confirmLabel.isNotBlank() && dismissLabel.isNotBlank())
    val glass = windowGlass()
    val shape = MaterialTheme.shapes.extraLarge
    AlertDialog(
        onDismissRequest = onDismiss,
        modifier = if (glass == null) modifier else modifier.clip(shape).then(glass.panel).border(glass.rim, shape),
        shape = shape,
        containerColor = if (glass == null) AlertDialogDefaults.containerColor else Color.Transparent,
        icon = icon,
        title = { Text(title) },
        text = text,
        confirmButton = {
            TextButton(
                onClick = onConfirm, modifier = Modifier.heightIn(min = 48.dp),
                colors = if (destructive) ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.error)
                    else ButtonDefaults.textButtonColors()
            ) { Text(confirmLabel) }
        },
        dismissButton = {
            TextButton(onClick = onDismiss, modifier = Modifier.heightIn(min = 48.dp)) { Text(dismissLabel) }
        }
    )
}

/** One native modal surface; host controls whether it is present. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GoreeExpressiveBottomSheet(
    title: String,
    dismissLabel: String,
    onDismiss: () -> Unit,
    content: @Composable ColumnScope.() -> Unit
) {
    require(title.isNotBlank() && dismissLabel.isNotBlank())
    val glass = windowGlass()
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = if (glass == null) BottomSheetDefaults.ContainerColor else Color.Transparent,
        contentColor = MaterialTheme.colorScheme.onSurface,
        // The handle is the first thing drawn in the sheet, and the sheet cuts it to shape.
        dragHandle = { Box(glass?.everythingBehind ?: Modifier) { BottomSheetDefaults.DragHandle() } },
        sheetState = rememberBottomSheetState(SheetValue.Hidden, setOf(SheetValue.Hidden, SheetValue.Expanded)),
        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp)
    ) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 20.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(title, Modifier.weight(1f), style = MaterialTheme.typography.titleLarge)
            TextButton(onClick = onDismiss, modifier = Modifier.heightIn(min = 48.dp)) {
                Text(dismissLabel)
            }
        }
        Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp), content = content)
    }
}

/** Flat settings row with native button semantics. */
@Composable
fun GoreeSettingsAction(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    description: String? = null,
    enabled: Boolean = true,
    icon: (@Composable () -> Unit)? = null
) {
    require(label.isNotBlank())
    ListItem(
        enabled = enabled,
        supportingContent = description?.let { text -> { Text(text) } },
        leadingContent = icon,
        modifier = modifier.fillMaxWidth().heightIn(min = 48.dp)
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick),
        colors = ListItemDefaults.colors(
            containerColor = Color.Transparent,
            disabledContainerColor = Color.Transparent,
            contentColor = MaterialTheme.colorScheme.onSurface
        )
    ) { Text(label) }
}
