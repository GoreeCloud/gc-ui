import QtQuick
import QtTest
import "../../platform/generated/qt" as GC

TestCase {
    name: "CanonicalQtQuickShapeTokens"

    GC.GCUIShapeTokens { id: tokens }

    Component {
        id: surface
        Rectangle {
            width: 160
            height: 88
            radius: tokens.radiusLg
        }
    }

    function test_canonicalRadiusRoles() {
        compare(tokens.radiusSm, 12)
        compare(tokens.radiusMd, 18)
        compare(tokens.radiusLg, 26)
        compare(tokens.radiusXl, 36)
    }

    function test_nativeRectangleBinding() {
        let item = createTemporaryObject(surface, null)
        verify(item !== null)
        compare(item.radius, tokens.radiusLg)
        compare(item.width, 160)
        compare(item.height, 88)
    }
}
