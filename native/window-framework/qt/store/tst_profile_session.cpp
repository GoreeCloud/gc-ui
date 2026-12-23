#include "ProfileSession.h"
#include <QtTest>
#include <QTemporaryDir>
#include <QQmlEngine>
#include <QQmlComponent>
#include <QFile>
#include <QJsonDocument>
#include <QScopedPointer>
using Gwf::ProfileStore;
using Gwf::ProfileSession;
class TestSession : public QObject {
    Q_OBJECT
private slots:
    void scopeAndConflict(){
        QTemporaryDir dir; QVERIFY(dir.isValid());
        ProfileStore store(dir.path(),GWF_PROFILE_MODULE);
        auto global=store.save("global",R"({"version":1,"radius":"lg"})","missing");
        QCOMPARE(global.status,QString("ok"));
        ProfileSession one(dir.path(),GWF_PROFILE_MODULE,"files");
        ProfileSession two(dir.path(),GWF_PROFILE_MODULE,"files");
        QVERIFY(!one.save(R"({"version":1})"));
        QVERIFY(one.reload()); QVERIFY(two.reload());
        QCOMPARE(one.source(),QString("global"));
        QVERIFY(one.save(R"({"version":1,"appearance":"dark","radius":"sm"})"));
        QCOMPARE(one.source(),QString("application"));
        QVERIFY(!two.save(R"({"version":1,"radius":"md"})"));
        QCOMPARE(two.status(),QString("conflict"));
        QVERIFY(!two.ready());
        QVERIFY(!two.reset());
        QVERIFY(two.reload()); QVERIFY(two.ready());
        QVERIFY(two.profileText().contains("\"radius\":\"sm\""));
        QVERIFY(!two.save(R"({"version":1,"version":1})"));
        QCOMPARE(two.status(),QString("invalid")); QVERIFY(two.ready());
        QVERIFY(two.reset());
        QVERIFY(two.profileText().contains("\"radius\":\"xl\""));
        QCOMPARE(store.read("global").revision,global.revision);
        ProfileSession forbidden(dir.path(),GWF_PROFILE_MODULE,"global");
        QVERIFY(!forbidden.reload()); QVERIFY(!forbidden.reset());
    }
    void inheritedRevisionConflict(){
        QTemporaryDir dir; QVERIFY(dir.isValid());
        ProfileStore store(dir.path(),GWF_PROFILE_MODULE);
        ProfileSession app(dir.path(),GWF_PROFILE_MODULE,"files");
        QVERIFY(app.reload());
        auto global=store.save("global",R"({"version":1,"radius":"lg"})","missing");
        QCOMPARE(global.status,QString("ok"));
        QVERIFY(!app.save(R"({"version":1,"radius":"sm"})"));
        QCOMPARE(app.status(),QString("conflict"));
        QCOMPARE(store.read("files").status,QString("missing"));
        QVERIFY(app.reload());
        auto changed=store.save("global",R"({"version":1,"radius":"md"})",global.revision);
        QCOMPARE(changed.status,QString("ok"));
        QVERIFY(!app.reset());
        QCOMPARE(app.status(),QString("conflict"));
        QCOMPARE(store.read("files").status,QString("missing"));
        QVERIFY(app.reload());
        QVERIFY(app.save(R"({"version":1,"radius":"sm"})"));
        QCOMPARE(app.source(),QString("application"));
        auto again=store.save("global",R"({"version":1,"radius":"lg"})",changed.revision);
        QCOMPARE(again.status,QString("ok"));
        QVERIFY(app.reset()); // Own override no longer depends on global.
        QCOMPARE(store.read("global").revision,again.revision);
    }
    void loadFailurePreservesState(){
        QTemporaryDir dir; QVERIFY(dir.isValid());
        ProfileSession s(dir.path(),GWF_PROFILE_MODULE,"files");
        QVERIFY(s.reload());
        QVERIFY(s.save(R"({"version":1,"radius":"lg"})"));
        const auto prior=s.profileText();
        QFile f(dir.filePath("app-files.json"));
        QVERIFY(f.open(QIODevice::WriteOnly|QIODevice::Truncate));
        QCOMPARE(f.write("corrupt"),qint64(7)); f.close();
        QVERIFY(!s.reload()); QVERIFY(!s.ready());
        QCOMPARE(s.profileText(),prior);
        QVERIFY(!s.reset());
        QVERIFY(f.open(QIODevice::ReadOnly));
        QCOMPARE(f.readAll(),QByteArray("corrupt"));
    }
    void geometryStartupAndCapture(){
        QTemporaryDir dir; QVERIFY(dir.isValid());
        ProfileSession session(dir.path(),GWF_PROFILE_MODULE,"files");
        QVERIFY(session.reload());
        QVERIFY(session.save(R"({"version":1,"rememberSize":true,"windowWidth":1600,"windowHeight":1000,"startupState":"maximized","radius":"lg"})"));
        QQmlEngine engine;
        QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_STORED_WINDOW));
        QVERIFY2(component.isReady(),qPrintable(component.errorString()));
        QFile tokens(GWF_TOKENS); QVERIFY(tokens.open(QIODevice::ReadOnly));
        const auto design=QJsonDocument::fromJson(tokens.readAll()).toVariant();
        QScopedPointer<QObject> window(component.createWithInitialProperties({
            {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&session))},
            {"designTokens",design},{"availableClientWidth",1000},{"availableClientHeight",700}
        }));
        QVERIFY2(window,qPrintable(component.errorString()));
        QVariant out;
        QVERIFY(QMetaObject::invokeMethod(window.data(),"rememberCurrentSize",Q_RETURN_ARG(QVariant,out)));
        QVERIFY(!out.toBool());
        QVERIFY(QMetaObject::invokeMethod(window.data(),"showWithPreferences",Q_RETURN_ARG(QVariant,out)));
        QVERIFY(out.toBool());
        QCOMPARE(window->property("width").toInt(),1000);
        QCOMPARE(window->property("height").toInt(),700);
        QCOMPARE(window->property("visibility").toInt(),2); // QWindow::Windowed
        window->setProperty("width",900); window->setProperty("height",650);
        QVERIFY(QMetaObject::invokeMethod(window.data(),"rememberCurrentSize",Q_RETURN_ARG(QVariant,out)));
        QVERIFY(out.toBool());
        QVERIFY(session.profileText().contains(R"("windowWidth":900)"));
        QVERIFY(session.profileText().contains(R"("radius":"lg")"));
        QVERIFY(QMetaObject::invokeMethod(window.data(),"showWithPreferences",Q_RETURN_ARG(QVariant,out)));
        QVERIFY(!out.toBool());
        QCOMPARE(window->property("width").toInt(),900);
        ProfileSession next(dir.path(),GWF_PROFILE_MODULE,"files");
        QVERIFY(next.reload());
        QScopedPointer<QObject> fresh(component.createWithInitialProperties({
            {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&next))},
            {"designTokens",design},{"availableClientWidth",1200},{"availableClientHeight",800},
            {"allowStartupMaximized",true}
        }));
        QVERIFY2(fresh,qPrintable(component.errorString()));
        QVERIFY(QMetaObject::invokeMethod(fresh.data(),"showWithPreferences",Q_RETURN_ARG(QVariant,out)));
        QVERIFY(out.toBool());
        QCOMPARE(fresh->property("visibility").toInt(),4); // QWindow::Maximized
        QVERIFY(QMetaObject::invokeMethod(fresh.data(),"rememberCurrentSize",Q_RETURN_ARG(QVariant,out)));
        QVERIFY(!out.toBool());
        QCOMPARE(next.profileText(),session.profileText());
    }
    void nativeWindowBinding(){
        QTemporaryDir dir; QVERIFY(dir.isValid());
        ProfileSession session(dir.path(),GWF_PROFILE_MODULE,"files");
        QVERIFY(session.reload());
        QVERIFY(session.save(R"({"version":1,"radius":"lg","appearance":"dark"})"));
        QQmlEngine engine;
        QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_STORED_WINDOW));
        QVERIFY2(component.isReady(),qPrintable(component.errorString()));
        QFile tokens(GWF_TOKENS); QVERIFY(tokens.open(QIODevice::ReadOnly));
        const auto design=QJsonDocument::fromJson(tokens.readAll()).toVariant();
        QScopedPointer<QObject> window(component.createWithInitialProperties({
            {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&session))},
            {"designTokens",design}
        }));
        QVERIFY2(window,qPrintable(component.errorString()));
        QCOMPARE(window->property("frameRadius").toInt(),26);
        QVERIFY(window->property("darkMode").toBool());
        QVERIFY(!window->property("customChrome").toBool());
        QVariant out;
        QVERIFY(QMetaObject::invokeMethod(window.data(),"savePreferences",Q_RETURN_ARG(QVariant,out),Q_ARG(QVariant,QVariant(QStringLiteral("{\"version\":1,\"radius\":\"sm\",\"appearance\":\"light\"}")))));
        QVERIFY(out.toBool());
        QCOMPARE(window->property("frameRadius").toInt(),12);
        QVERIFY(!window->property("darkMode").toBool());
        QVERIFY(QMetaObject::invokeMethod(window.data(),"resetPreferences",Q_RETURN_ARG(QVariant,out)));
        QVERIFY(out.toBool());
        QCOMPARE(window->property("frameRadius").toInt(),36);
        ProfileSession restarted(dir.path(),GWF_PROFILE_MODULE,"files");
        QVERIFY(restarted.reload());
        QCOMPARE(restarted.profileText(),session.profileText());
    }
};
QTEST_MAIN(TestSession)
#include "tst_profile_session.moc"
