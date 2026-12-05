#include "ProfileSession.h"
#include <QtTest>
#include <QTemporaryDir>
#include <QQmlEngine>
#include <QQmlComponent>
#include <QQuickWindow>
#include <QFile>
#include <QJsonDocument>
#include <QScopedPointer>
using Gwf::ProfileSession;
using Gwf::ProfileStore;
class TestStudioHost : public QObject {
 Q_OBJECT
 static bool invoke(QObject *obj,const char *method,QVariant a=QVariant(),QVariant b=QVariant()){
     QVariant out;
     bool called;
     if(b.isValid()) called=QMetaObject::invokeMethod(obj,method,Q_RETURN_ARG(QVariant,out),Q_ARG(QVariant,a),Q_ARG(QVariant,b));
     else if(a.isValid()) called=QMetaObject::invokeMethod(obj,method,Q_RETURN_ARG(QVariant,out),Q_ARG(QVariant,a));
     else called=QMetaObject::invokeMethod(obj,method,Q_RETURN_ARG(QVariant,out));
     return called && out.toBool();
 }
private slots:
 void realSessionAndClose(){
    QTemporaryDir dir; QVERIFY(dir.isValid());
    ProfileSession session(dir.path(),GWF_PROFILE_MODULE,"window-studio-preview");
    QVERIFY(session.reload());
    QQmlEngine engine;
    QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_STUDIO_WINDOW));
    QVERIFY2(component.isReady(),qPrintable(component.errorString()));
    QFile tokens(GWF_TOKENS); QVERIFY(tokens.open(QIODevice::ReadOnly));
    QScopedPointer<QObject> root(component.createWithInitialProperties({
        {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&session))},
        {"designTokens",QJsonDocument::fromJson(tokens.readAll()).toVariant()}
    }));
    QVERIFY2(root,qPrintable(component.errorString()));
    auto *window=qobject_cast<QQuickWindow*>(root.data()); QVERIFY(window);
    auto *editor=window->findChild<QObject*>("studioEditor"); QVERIFY(editor);
    window->showNormal();
    QVERIFY(invoke(editor,"editField","radius","lg"));
    QVERIFY(window->property("hasUnsavedChanges").toBool());
    ProfileStore store(dir.path(),GWF_PROFILE_MODULE);
    QCOMPARE(store.read("window-studio-preview").status,QString("missing"));
    QVERIFY(invoke(editor,"saveDraft"));
    QVERIFY(!window->property("hasUnsavedChanges").toBool());
    ProfileSession restarted(dir.path(),GWF_PROFILE_MODULE,"window-studio-preview");
    QVERIFY(restarted.reload());
    QVERIFY(restarted.profileText().contains(R"("radius":"lg")"));
    QVERIFY(invoke(editor,"editField","radius","sm"));
    QVERIFY(!window->close());
    QVERIFY(window->isVisible());
    auto *dialog=window->findChild<QObject*>("studioCloseDialog"); QVERIFY(dialog);
    QTRY_VERIFY(dialog->property("visible").toBool());
    QVERIFY(QMetaObject::invokeMethod(dialog,"reject"));
    QVERIFY(window->isVisible());
    QVERIFY(window->property("hasUnsavedChanges").toBool());
    QVERIFY(!window->close());
    QVERIFY(QMetaObject::invokeMethod(dialog,"accept"));
    QTRY_VERIFY(!window->isVisible());
    QCOMPARE(store.read("window-studio-preview").text,restarted.profileText());
 }
 void realConflict(){
    QTemporaryDir dir; QVERIFY(dir.isValid());
    ProfileSession session(dir.path(),GWF_PROFILE_MODULE,"window-studio-preview");
    ProfileSession other(dir.path(),GWF_PROFILE_MODULE,"window-studio-preview");
    QVERIFY(session.reload()); QVERIFY(other.reload());
    QQmlEngine engine;
    QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_STUDIO_WINDOW));
    QFile tokens(GWF_TOKENS); QVERIFY(tokens.open(QIODevice::ReadOnly));
    QScopedPointer<QObject> root(component.createWithInitialProperties({
        {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&session))},
        {"designTokens",QJsonDocument::fromJson(tokens.readAll()).toVariant()}
    }));
    QVERIFY2(root,qPrintable(component.errorString()));
    auto *editor=root->findChild<QObject*>("studioEditor"); QVERIFY(editor);
    QVERIFY(invoke(editor,"editField","radius","lg"));
    QVERIFY(other.save(R"({"version":1,"radius":"sm"})"));
    QVERIFY(!invoke(editor,"saveDraft"));
    QCOMPARE(session.status(),QString("conflict"));
    QVERIFY(editor->property("dirty").toBool());
    QVERIFY(!invoke(editor,"reloadSaved",false));
    QVERIFY(invoke(editor,"reloadSaved",true));
    QVERIFY(!editor->property("dirty").toBool());
    QVERIFY(editor->property("draftText").toString().contains(R"("radius":"sm")"));
 }
};
QTEST_MAIN(TestStudioHost)
#include "tst_studio_host.moc"
