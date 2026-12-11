#include "SystemGeometryAdapter.h"
#include "ProfileSession.h"
#include <QtTest>
#include <QQmlEngine>
#include <QQmlComponent>
#include <QQuickWindow>
#include <QQuickItem>
#include <QTemporaryDir>
#include <QScreen>
#include <QFile>
#include <QJsonDocument>
#include <QScopedPointer>
using Gwf::SystemGeometryAdapter;
using Gwf::ProfileSession;
using Gwf::ProfileStore;
class TestConsumerWindow : public QObject {
    Q_OBJECT
    QVariantMap capabilities() const {
        return {{"customChrome",true},{"close",true},{"minimize",true},
                {"maximizeRestore",true},{"moveResize",true},{"accessibleControls",true}};
    }
    QVariant tokens() const {
        QFile file(GWF_TOKENS);
        if (!file.open(QIODevice::ReadOnly)) return {};
        return QJsonDocument::fromJson(file.readAll()).toVariant();
    }
    QObject *create(QQmlComponent &component, ProfileSession &session,
                    SystemGeometryAdapter *adapter, bool qualified, bool contrast) {
        auto available=QGuiApplication::primaryScreen()->availableGeometry().size();
        QVariantMap inputs={{"designTokens",tokens()},
            {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&session))},
            {"hostCapabilities",qualified?capabilities():QVariantMap{}},
            {"highContrast",contrast},
            {"availableClientWidth",available.width()},
            {"availableClientHeight",available.height()}};
        if (adapter) inputs["hostGeometryAdapter"]=QVariant::fromValue(static_cast<QObject*>(adapter));
        return component.createWithInitialProperties(inputs);
    }
    bool showPrepared(QObject *window) {
        QVariant result;
        return QMetaObject::invokeMethod(window,"showWithPreferences",Q_RETURN_ARG(QVariant,result)) && result.toBool();
    }
    bool click(QObject *root,const char *name) {
        // Invoke only this fixture's own Qt signal, not desktop pointer injection.
        auto *button=root->findChild<QObject*>(QString::fromLatin1(name));
        return button && QMetaObject::invokeMethod(button,"clicked");
    }
private slots:
    void fallbackBoundary(){
        QTemporaryDir root; QVERIFY(root.isValid());
        ProfileSession session(root.path(),GWF_PROFILE_MODULE,"preview-files");
        QVERIFY(session.reload());
        QQmlEngine engine;
        QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_CONSUMER));
        QVERIFY2(component.isReady(),qPrintable(component.errorString()));
        for(int mode=0;mode<3;++mode){
            SystemGeometryAdapter adapter;
            QScopedPointer<QObject> object(create(component,session,mode==0?nullptr:&adapter,mode!=1,mode==2));
            QVERIFY2(object,qPrintable(component.errorString()));
            auto *window=qobject_cast<QQuickWindow*>(object.data()); QVERIFY(window);
            if(mode!=0) QVERIFY(adapter.bind(window));
            QVERIFY(!object->property("customChrome").toBool());
            QVERIFY(!window->flags().testFlag(Qt::FramelessWindowHint));
        }
        ProfileStore store(root.path(),GWF_PROFILE_MODULE);
        QCOMPARE(store.read("preview-files").status,QString("missing"));
    }
    void profileBackedActions(){
        QTemporaryDir root; QVERIFY(root.isValid());
        ProfileStore store(root.path(),GWF_PROFILE_MODULE);
        auto global=store.save("global",R"({"version":1,"radius":"lg","rememberSize":true,"windowWidth":700,"windowHeight":460})","missing");
        QCOMPARE(global.status,QString("ok"));
        ProfileSession session(root.path(),GWF_PROFILE_MODULE,"preview-files");
        QVERIFY(session.reload());
        QCOMPARE(session.source(),QString("global"));
        SystemGeometryAdapter adapter;
        QQmlEngine engine;
        QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_CONSUMER));
        QVERIFY2(component.isReady(),qPrintable(component.errorString()));
        QScopedPointer<QObject> object(create(component,session,&adapter,true,false));
        QVERIFY2(object,qPrintable(component.errorString()));
        auto *window=qobject_cast<QQuickWindow*>(object.data()); QVERIFY(window);
        QVERIFY(!object->property("customChrome").toBool());
        QVERIFY(adapter.bind(window));
        QVERIFY(object->property("customChrome").toBool());
        QVERIFY(showPrepared(object.data()));
        QVERIFY(QTest::qWaitForWindowExposed(window,5000));
        QCOMPARE(window->visibility(),QWindow::Windowed);
        QCOMPARE(window->size(),QSize(700,460));
        qInfo("Initial normal client size: %dx%d",window->width(),window->height());
        QCOMPARE(store.read("preview-files").status,QString("missing"));
        QCOMPARE(object->property("frameRadius").toInt(),26);
        QVERIFY(!showPrepared(object.data()));
        auto *expand=object->findChild<QObject*>("gwfExpand"); QVERIFY(expand);
        QVERIFY(click(object.data(),"fixtureDraftAction"));
        QVERIFY(object->property("draftDirty").toBool());
        QVERIFY(click(object.data(),"gwfDismiss"));
        QCOMPARE(object->property("vetoCount").toInt(),1);
        QVERIFY(window->isVisible());
        QVERIFY(click(object.data(),"gwfExpand"));
        QTRY_COMPARE_WITH_TIMEOUT(window->visibility(),QWindow::Maximized,5000);
        QTRY_COMPARE(expand->property("actionName").toString(),QString("Restore window"));
        // On Wayland require a compositor-configured size change as well as Qt state.
        if(QGuiApplication::platformName()=="wayland")
            QTRY_VERIFY_WITH_TIMEOUT(window->width()>700 && window->height()>460,5000);
        qInfo("Maximized client size: %dx%d",window->width(),window->height());
        QVariant captured;
        QVERIFY(QMetaObject::invokeMethod(object.data(),"rememberCurrentSize",Q_RETURN_ARG(QVariant,captured)));
        QVERIFY(!captured.toBool());
        QCOMPARE(store.read("preview-files").status,QString("missing"));
        QVERIFY(!adapter.beginMove());
        QVERIFY(!adapter.beginResize(Qt::LeftEdge));
        QVERIFY(click(object.data(),"gwfExpand"));
        QTRY_COMPARE_WITH_TIMEOUT(window->visibility(),QWindow::Windowed,5000);
        QTRY_COMPARE_WITH_TIMEOUT(window->size(),QSize(700,460),5000);
        QCOMPARE(expand->property("actionName").toString(),QString("Maximize window"));
        qInfo("Restored normal client size: %dx%d",window->width(),window->height());
        // Qt's minimized state does not attest that the compositor visibly hid it.
        QVERIFY(click(object.data(),"gwfDock"));
        QTRY_COMPARE_WITH_TIMEOUT(window->visibility(),QWindow::Minimized,5000);
        window->showNormal();
        QTRY_COMPARE_WITH_TIMEOUT(window->visibility(),QWindow::Windowed,5000);
        QVERIFY(QTest::qWaitForWindowExposed(window,5000));
        QTRY_COMPARE_WITH_TIMEOUT(window->size(),QSize(700,460),5000);
        QCOMPARE(store.read("preview-files").status,QString("missing"));
        QVERIFY(click(object.data(),"fixtureRememberSize"));
        QCOMPARE(session.source(),QString("application"));
        QVERIFY(session.profileText().contains(R"("windowWidth":700)"));
        QVERIFY(session.profileText().contains(R"("windowHeight":460)"));
        QCOMPARE(store.read("global").revision,global.revision);
        QCOMPARE(store.read("files").status,QString("missing"));
        ProfileSession next(root.path(),GWF_PROFILE_MODULE,"preview-files");
        QVERIFY(next.reload());
        QCOMPARE(next.profileText(),session.profileText());
        QVERIFY(click(object.data(),"fixtureDraftAction"));
        QVERIFY(!object->property("draftDirty").toBool());
        QVERIFY(click(object.data(),"gwfDismiss"));
        QTRY_VERIFY(!window->isVisible());
        qInfo("PASS isolated profile-backed state-transition assertions; platform=%s",qPrintable(QGuiApplication::platformName()));
    }
};
QTEST_MAIN(TestConsumerWindow)
#include "tst_consumer_window.moc"
