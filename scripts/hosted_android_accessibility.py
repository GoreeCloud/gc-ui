"""Narrow, synthetic UIAutomator checks; never a substitute for TalkBack."""
import re

PACKAGE = "com.goreecloud.ui.samples.interop"

def action_node(nodes, label, enabled=True, checkable=False):
    matches = [node for node in nodes if node.get("package") == PACKAGE
               and node.get("text") == label]
    assert len(matches) == 1, "Missing or ambiguous semantic label: " + label
    node = matches[0]
    assert node.get("enabled") == str(enabled).lower(), "Unexpected enabled state: " + label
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
