#include "SystemGeometryAdapter.h"
#include <QtTest>
#include <QQmlEngine>
#include <QQmlComponent>
#include <QQuickWindow>
#include <QFile>
#include <QJsonDocument>
#include <QScopedPointer>
using Gwf::SystemGeometryAdapter;
class TestGeometry : public QObject {
    Q_OBJECT
private slots:
    void bindingBoundary(){
        SystemGeometryAdapter adapter;
        QVERIFY(!adapter.ready());
        QVERIFY(!adapter.beginMove());
        QVERIFY(!adapter.beginResize(Qt::LeftEdge));
        QWindow other;
        other.show();
        QVERIFY(!adapter.bind(&other));
        other.hide();
        auto target=std::make_unique<QWindow>();
        QVERIFY(adapter.bind(target.get()));
        QVERIFY(adapter.ready());
        QVERIFY(!adapter.bind(&other));
        QVERIFY(!adapter.beginMove());
        QVERIFY(!adapter.beginResize(Qt::LeftEdge));
        target->show();
        QVERIFY(!adapter.beginMove()); // native chrome
        QVERIFY(!adapter.beginResize(Qt::RightEdge));
        target->hide();
        target.reset();
        QVERIFY(!adapter.ready());
        QVERIFY(!adapter.bind(&other));
    }
    void nativeWindowStartup(){
        SystemGeometryAdapter adapter;
        QQmlEngine engine;
        QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_WINDOW));
        QVERIFY2(component.isReady(),qPrintable(component.errorString()));
        QFile tokens(GWF_TOKENS); QVERIFY(tokens.open(QIODevice::ReadOnly));
        QScopedPointer<QObject> root(component.createWithInitialProperties({
            {"designTokens",QJsonDocument::fromJson(tokens.readAll()).toVariant()},
            {"hostCustomChromeQualified",true},
            {"hostGeometryAdapter",QVariant::fromValue(static_cast<QObject*>(&adapter))},
            {"title","GoreeCloud isolated custom chrome qualification"}
        }));
        QVERIFY2(root,qPrintable(component.errorString()));
        auto *window=qobject_cast<QQuickWindow*>(root.data()); QVERIFY(window);
        QVERIFY(!root->property("customChrome").toBool());
        QVERIFY(adapter.bind(window));
        QVERIFY(root->property("customChrome").toBool());
        window->showNormal();
        QVERIFY(QTest::qWaitForWindowExposed(window,5000));
        QVERIFY(window->flags().testFlag(Qt::FramelessWindowHint));
        QCOMPARE(window->visibility(),QWindow::Windowed);
        QVERIFY(!adapter.beginResize(int(Qt::LeftEdge)|int(Qt::RightEdge)));
        // A successful request is not proof of movement. Do not manufacture a
        // compositor input serial or issue an unprompted drag on a real desktop.
        if(QGuiApplication::platformName()=="offscreen"){
            QVariant result;
            QVERIFY(QMetaObject::invokeMethod(root.data(),"requestSystemGeometry",Q_RETURN_ARG(QVariant,result),
                Q_ARG(QVariant,QVariant("move")),Q_ARG(QVariant,QVariant(0))));
            QVERIFY(!result.toBool());
            QVERIFY(!root->property("geometryFeedback").toString().isEmpty());
        }
        window->close();
        QTRY_VERIFY(!window->isVisible());
    }
};
QTEST_MAIN(TestGeometry)
#include "tst_system_geometry.moc"
