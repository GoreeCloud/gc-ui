package com.goreecloud.ui.material3

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.draw.clip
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
    NavigationBar(
        modifier = modifier.navigationBarsPadding()
            .padding(horizontal = 16.dp, vertical = 8.dp)
            .clip(RoundedCornerShape(GeneratedGoreePalettes.radiusLG.dp)),
        containerColor = GoreeCloudTheme.colors.lensSolid,
        contentColor = MaterialTheme.colorScheme.onSurface,
        tonalElevation = 3.dp,
        windowInsets = WindowInsets(0, 0, 0, 0)
    ) {
        Surface(
            modifier = Modifier.widthIn(max = 480.dp),
            shape = RoundedCornerShape(32.dp),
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
                    Surface(
                        shape = RoundedCornerShape(28.dp),
                        color = if (selected) MaterialTheme.colorScheme.secondaryContainer
                            else androidx.compose.ui.graphics.Color.Transparent,
                        contentColor = if (selected) MaterialTheme.colorScheme.onSecondaryContainer
                            else MaterialTheme.colorScheme.onSurface
                    ) {
                        Column(
                            modifier = Modifier.widthIn(min = 60.dp, max = 160.dp)
                                .heightIn(min = 52.dp)
                                .clip(RoundedCornerShape(28.dp))
                                .selectable(selected = selected, role = Role.Tab, onClick = {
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
