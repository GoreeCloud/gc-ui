package com.goreecloud.ui.material3

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

data class GoreeDestination(
    val id: String,
    val label: String,
    val icon: @Composable () -> Unit
)

/**
 * Scaffold bottomBar companion. Apply Scaffold contentPadding to scroll content.
 * Avoid duplicate nav bars; this control reserves gesture insets.
 */
@Composable
fun GoreeFloatingNavigationBar(
    destinations: List<GoreeDestination>,
    selectedId: String,
    onDestinationSelected: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    require(destinations.size in 3..5) { "Use 3–5 compact primary destinations" }
    require(destinations.all { it.id.isNotBlank() && it.label.isNotBlank() }) {
        "Destination identifiers and accessible labels must be nonempty"
    }
    require(destinations.map { it.id }.distinct().size == destinations.size) {
        "Destination identifiers must be unique"
    }
    require(destinations.any { it.id == selectedId }) {
        "Selected destination must be present"
    }
    // The item radius stays inside the bar's rounded outline at the first and last item.
    val barShape = RoundedCornerShape(GeneratedGoreePalettes.radiusLG.dp)
    val itemShape = RoundedCornerShape(GeneratedGoreePalettes.radiusMD.dp)
    Box(
        modifier = modifier.fillMaxWidth().navigationBarsPadding()
            .padding(horizontal = 12.dp, vertical = 6.dp),
        contentAlignment = Alignment.Center
    ) {
        Surface(
            modifier = Modifier.widthIn(max = 480.dp),
            shape = barShape,
            color = GoreeCloudTheme.colors.lensSolid,
            contentColor = MaterialTheme.colorScheme.onSurface,
            tonalElevation = 3.dp,
            shadowElevation = 3.dp
        ) {
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState())
                    .selectableGroup().padding(4.dp),
                horizontalArrangement = Arrangement.spacedBy(2.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                destinations.forEach { destination ->
                    val selected = destination.id == selectedId
                    // Large text can overflow the bar; keep the current destination visible.
                    val visibility = remember(destination.id) { BringIntoViewRequester() }
                    LaunchedEffect(selected) { if (selected) visibility.bringIntoView() }
                    Surface(
                        modifier = Modifier.bringIntoViewRequester(visibility),
                        shape = itemShape,
                        color = if (selected) MaterialTheme.colorScheme.secondaryContainer
                            else Color.Transparent,
                        contentColor = if (selected) MaterialTheme.colorScheme.onSecondaryContainer
                            else MaterialTheme.colorScheme.onSurface
                    ) {
                        Column(
                            modifier = Modifier.widthIn(min = 60.dp, max = 160.dp)
                                .heightIn(min = 52.dp)
                                .clip(itemShape)
                                .selectable(selected = selected, role = Role.Tab, onClick = {
                                    // A repeated tap must not trigger a second navigation.
                                    if (destination.id != selectedId) onDestinationSelected(destination.id)
                                }).padding(horizontal = 6.dp, vertical = 4.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(2.dp, Alignment.CenterVertically)
                        ) {
                            destination.icon()
                            Text(destination.label, style = MaterialTheme.typography.labelMedium,
                                textAlign = TextAlign.Center)
                        }
                    }
                }
            }
        }
    }
}
