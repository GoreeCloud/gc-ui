package com.goreecloud.ui.material3

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.dp

internal fun textActionReady(value: TextFieldValue, enabled: Boolean, pending: Boolean): Boolean =
    enabled && !pending && value.composition == null && value.text.isNotBlank()

internal fun draftLength(text: String): Int = text.codePointCount(0, text.length)

private fun requireLabel(label: String) {
    require(label.isNotBlank()) { "A localized control label is required" }
}

/** Controlled search input. Only explicit submission invokes a search. */
@Composable
fun GoreeExpressiveSearch(
    query: TextFieldValue,
    onQueryChange: (TextFieldValue) -> Unit,
    onSearch: (String) -> Unit,
    label: String,
    searchLabel: String,
    clearLabel: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    searching: Boolean = false,
    leadingIcon: (@Composable () -> Unit)? = null
) {
    listOf(label, searchLabel, clearLabel).forEach(::requireLabel)
    val ready = textActionReady(query, enabled, searching)
    val submit: () -> Unit = {
        if (ready) onSearch(query.text.trim())
    }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(4.dp)) {
        OutlinedTextField(
            value = query,
            onValueChange = onQueryChange,
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
            enabled = enabled,
            label = { Text(label) },
            leadingIcon = leadingIcon,
            trailingIcon = if (query.text.isNotEmpty()) {
                {
                    TextButton(
                        onClick = { onQueryChange(TextFieldValue("", TextRange.Zero)) },
                        enabled = enabled,
                        modifier = Modifier.sizeIn(minWidth = 48.dp, minHeight = 48.dp)
                    ) { Text(clearLabel) }
                }
            } else null,
            singleLine = true,
            shape = RoundedCornerShape(26.dp),
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            keyboardActions = KeyboardActions(onSearch = { submit() })
        )
        TextButton(
            onClick = submit,
            enabled = ready,
            modifier = Modifier.align(Alignment.End).heightIn(min = 48.dp)
        ) { Text(searchLabel) }
    }
}

/** Field validation is supplied by the host; never infer validity from appearance. */
@Composable
fun GoreeExpressiveTextInput(
    value: TextFieldValue,
    onValueChange: (TextFieldValue) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    supportingText: String? = null,
    errorText: String? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    singleLine: Boolean = true,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default
) {
    requireLabel(label)
    errorText?.let(::requireLabel)
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        modifier = modifier.fillMaxWidth().heightIn(min = 48.dp),
        label = { Text(label) },
        enabled = enabled,
        readOnly = readOnly,
        isError = errorText != null,
        supportingText = (errorText ?: supportingText)?.let { message -> { Text(message) } },
        singleLine = singleLine,
        shape = RoundedCornerShape(18.dp),
        keyboardOptions = keyboardOptions
    )
}

/** A bounded, multiline draft. The host owns sending, persistence and reset. */
@Composable
fun GoreeExpressiveComposer(
    draft: TextFieldValue,
    onDraftChange: (TextFieldValue) -> Unit,
    onSubmit: (String) -> Unit,
    label: String,
    submitLabel: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    sending: Boolean = false,
    pendingLabel: String? = null,
    maxCodePoints: Int = 4000,
    limitMessage: ((Int, Int) -> String)? = null,
    attachmentLabel: String? = null,
    onAttachment: (() -> Unit)? = null
) {
    listOf(label, submitLabel).forEach(::requireLabel)
    pendingLabel?.let(::requireLabel)
    require(maxCodePoints > 0)
    require((attachmentLabel == null) == (onAttachment == null))
    attachmentLabel?.let(::requireLabel)
    val count = draftLength(draft.text)
    val tooLong = count > maxCodePoints
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(
            value = draft,
            onValueChange = onDraftChange,
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
            label = { Text(label) },
            enabled = enabled,
            readOnly = sending,
            minLines = 2,
            maxLines = 6,
            isError = tooLong,
            supportingText = limitMessage?.let { format -> { Text(format(count, maxCodePoints)) } },
            shape = RoundedCornerShape(26.dp),
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Default)
        )
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End,
            verticalAlignment = Alignment.CenterVertically) {
            if (attachmentLabel != null && onAttachment != null) {
                TextButton(onClick = onAttachment, enabled = enabled && !sending,
                    modifier = Modifier.heightIn(min = 48.dp)) { Text(attachmentLabel) }
                Spacer(Modifier.weight(1f))
            }
            Button(
                onClick = {
                    if (!tooLong && textActionReady(draft, enabled, sending)) onSubmit(draft.text)
                },
                enabled = !tooLong && textActionReady(draft, enabled, sending),
                modifier = Modifier.heightIn(min = 48.dp),
                shape = RoundedCornerShape(50)
            ) { Text(if (sending) pendingLabel ?: submitLabel else submitLabel) }
        }
    }
}
