"""Narrow, synthetic UIAutomator checks; never a substitute for TalkBack."""
import re

PACKAGE = "com.goreecloud.ui.samples.interop"

def action_node(nodes, label, enabled=True, checkable=False):
    matches = [node for node in nodes if node.get("package") == PACKAGE
               and node.get("text") == label]
    assert len(matches) == 1, "Missing or ambiguous semantic label: " + label
    # UIAutomator can expose a Text child separately from the action container.
    # Use the nearest actual action ancestor, not the label's enabled attribute.
    parents = {child: parent for parent in nodes for child in parent if child.tag == "node"}
    node = matches[0]
    def is_action(candidate):
        return (candidate.get("clickable") == "true" or
                candidate.get("checkable") == "true" or
                candidate.get("class") in ("android.widget.Button", "android.widget.ImageButton",
                                           "android.widget.Switch", "android.widget.CompoundButton"))
    while not is_action(node) and node in parents and parents[node].get("package") == PACKAGE:
        node = parents[node]
    assert is_action(node), "No action container for label: " + label
    assert node.get("enabled") == str(enabled).lower(), "Unexpected enabled state: " + label + " class=" + str(node.get("class")) + " clickable=" + str(node.get("clickable")) + " enabled=" + str(node.get("enabled"))
    if enabled:
        assert node.get("clickable") == "true", "Missing click action: " + label
    if checkable:
        assert node.get("checkable") == "true", "Missing toggle semantics: " + label
        assert node.get("checked") in ("true", "false"), "Missing toggle state: " + label
    return node

def target_dp(node, width, height, density):
    match = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node.get("bounds", ""))
    assert match, "Missing target bounds"
    x1, y1, x2, y2 = map(int, match.groups())
    assert 0 <= x1 < x2 <= width and 0 <= y1 < y2 <= height, "Target outside viewport"
    return ((x2-x1)*160/density, (y2-y1)*160/density)

def require_target(node, width, height, density):
    w, h = target_dp(node, width, height, density)
    assert w >= 48 and h >= 48, "Exposed action bounds below 48 dp"
    return {"widthDp": w, "heightDp": h}
