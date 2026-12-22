import QtQuick

GCUIRoundedTabButton {
    id: control
    GCUIShapeTokens { id: shapes }
    // The small radius would cross the bar's rounded outline at the first and last item.
    gcRadius: shapes.radiusMd
    // Preserve native selection and a full intrinsic target instead of squeezing labels.
    width: implicitWidth
    leftPadding: 12
    rightPadding: 12
}
