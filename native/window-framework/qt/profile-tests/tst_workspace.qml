import QtQuick
import QtQuick.Controls
import QtTest
import ".." as Gwf
import "CanonicalFixture.js" as Tokens

Item {
    width: 1400; height: 800
    Component {
        id: fixture
        Gwf.WorkspacePanes {
            width: 1240; height: 600
            designTokens: Tokens.tokens
            navigationComponent: TextField { text: "navigation state" }
            contentComponent: TextField { text: "draft content" }
            inspectorComponent: TextField { text: "inspector state" }
        }
    }
    TestCase {
        name: "WorkspacePanes"
        when: windowShown
        function test_responsiveState() {
            const w=createTemporaryObject(fixture,parent)
            verify(w)
            const nav=findChild(w,"gwfNavigationPane")
            const main=findChild(w,"gwfMainPane")
            const inspector=findChild(w,"gwfInspectorPane")
            verify(nav && main && inspector)
            tryVerify(function(){return nav.width>0 && main.width>0 && inspector.width>0})
            verify(w.showNavigation && w.showContent && w.showInspector)
            compare(nav.height,main.height)
            compare(inspector.height,main.height)
            verify(main.x>=nav.x+nav.width)
            verify(inspector.x>=main.x+main.width)
            verify(inspector.x+inspector.width<=w.width)
            const n=w.navigationItem, c=w.contentItem, i=w.inspectorItem
            c.text="unsaved fixture draft"
            w.width=800
            tryVerify(function(){return w.showNavigation && w.showContent && !w.showInspector})
            verify(w.selectPane("inspector"))
            verify(w.showInspector && !w.showContent)
            w.width=360
            verify(!w.showNavigation && !w.showContent && w.showInspector)
            verify(w.selectPane("navigation"))
            verify(w.showNavigation && !w.showContent && !w.showInspector)
            verify(w.selectPane("content"))
            verify(!w.showNavigation && w.showContent && !w.showInspector)
            compare(w.navigationItem,n);compare(w.contentItem,c);compare(w.inspectorItem,i)
            compare(c.text,"unsaved fixture draft")
            verify(!w.selectPane("unknown"))
            w.width=1240
            tryVerify(function(){return w.showNavigation && w.showContent && w.showInspector})
            w.darkMode=true
            compare(nav.color,Qt.color(Tokens.tokens.semantic.dark["surface-tonal"]))
            w.highContrast=true
            compare(nav.color,Qt.color(Tokens.tokens.semantic.dark.surface))
        }
        function test_keyboardSelection() {
            const w=createTemporaryObject(fixture,parent,{width:360})
            verify(w)
            const nav=findChild(w,"gwfPaneNavigationChoice")
            const content=findChild(w,"gwfPaneContentChoice")
            const inspector=findChild(w,"gwfPaneInspectorChoice")
            verify(nav && content && inspector)
            nav.forceActiveFocus(Qt.TabFocusReason)
            keyClick(Qt.Key_Space)
            compare(w.activePane,"navigation")
            verify(nav.checked && w.showNavigation && !w.showContent)
            keyClick(Qt.Key_Tab)
            tryVerify(function(){return content.activeFocus})
            keyClick(Qt.Key_Space)
            compare(w.activePane,"content")
            verify(content.checked && !nav.checked)
            for (const dark of [false, true]) {
                w.darkMode = dark
                const colors = Tokens.tokens.semantic[dark ? "dark" : "light"]
                for (const choice of [nav, content, inspector])
                    compare(choice.contentItem.color, Qt.color(colors.text), choice.text + " stays readable when selected")
            }
            w.darkMode = false
            inspector.forceActiveFocus(Qt.TabFocusReason)
            keyClick(Qt.Key_Space)
            compare(w.activePane,"inspector")
            verify(inspector.checked && !content.checked)
            w.selectPane("navigation")
            w.navigationItem.forceActiveFocus(Qt.TabFocusReason)
            verify(w.navigationItem.activeFocus)
            w.width=800
            compare(w.activePane,"content")
            verify(w.showNavigation && w.showContent)
            w.width=360
            verify(w.selectPane("inspector"))
            w.inspectorItem.forceActiveFocus(Qt.TabFocusReason)
            verify(w.inspectorItem.activeFocus)
            w.inspectorRequested=false
            tryVerify(function(){return content.activeFocus})
            verify(w.showContent)
        }
        function test_optionalPanes() {
            const w=createTemporaryObject(fixture,parent,{width:360})
            verify(w)
            verify(w.selectPane("inspector"))
            w.inspectorRequested=false
            compare(w.activePane,"content")
            verify(!w.selectPane("inspector"))
            verify(w.showContent)
            verify(w.selectPane("navigation"))
            w.navigationRequested=false
            compare(w.activePane,"content")
            verify(!w.selectPane("navigation"))
            verify(w.showContent)
            verify(!findChild(w,"gwfPaneSelector").visible)
        }
    }
}
