#include "ProfileSession.h"
#include "StudioScopeSession.h"
#include <QDir>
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
 void scopedProfiles(){
    QTemporaryDir dir; QVERIFY(dir.isValid());
    Gwf::StudioScopeSession session(dir.path(),GWF_PROFILE_MODULE);
    QVERIFY(session.reload()); QVERIFY(session.selectScope("global"));
    QVERIFY(session.save(R"({"version":1,"radius":"lg"})"));
    QVERIFY(session.selectScope("preview-files"));
    QCOMPARE(session.source(),QString("global"));
    ProfileStore store(dir.path(),GWF_PROFILE_MODULE);
    auto g=store.read("global");
    QCOMPARE(store.save("global",R"({"version":1,"radius":"md"})",g.revision).status,QString("ok"));
    QVERIFY(!session.save(R"({"version":1,"radius":"sm"})"));
    QCOMPARE(session.status(),QString("conflict"));
    QCOMPARE(store.read("preview-files").status,QString("missing"));
    QVERIFY(session.reload());
    QVERIFY(session.save(R"({"version":1,"radius":"sm"})"));
    QVERIFY(session.selectScope("preview-gallery"));
    QCOMPARE(session.source(),QString("global"));
    QVERIFY(session.profileText().contains(R"("radius":"md")"));
    QVERIFY(!session.selectScope("../outside"));
    QCOMPARE(session.scope(),QString("preview-gallery"));
    QQmlEngine engine;
    QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_STUDIO_WINDOW));
    QFile tokens(GWF_TOKENS); QVERIFY(tokens.open(QIODevice::ReadOnly));
    QScopedPointer<QObject> root(component.createWithInitialProperties({
        {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&session))},
        {"designTokens",QJsonDocument::fromJson(tokens.readAll()).toVariant()},
        {"scopeManagement",true}
    }));
    QVERIFY2(root,qPrintable(component.errorString()));
    auto *editor=root->findChild<QObject*>("studioEditor"); QVERIFY(editor);
    QVERIFY(invoke(editor,"editField","radius","xl"));
    QVERIFY(!invoke(editor,"switchScope","preview-files",false));
    QCOMPARE(session.scope(),QString("preview-gallery"));
    QVERIFY(editor->property("dirty").toBool());
    QVERIFY(invoke(editor,"switchScope","preview-files",true));
    QCOMPARE(session.scope(),QString("preview-files"));
    QVERIFY(editor->property("draftText").toString().contains(R"("radius":"sm")"));
    QVERIFY(!editor->property("dirty").toBool());
    QCOMPARE(store.read("preview-gallery").status,QString("missing"));
    QVERIFY(invoke(editor,"switchScope","global",false));
    QVERIFY(editor->property("draftText").toString().contains(R"("radius":"md")"));
    QVERIFY(invoke(editor,"editField","radius","xl"));
    QVERIFY(invoke(editor,"saveDraft"));
    QVERIFY(store.read("global").text.contains(R"("radius":"xl")"));
    QVERIFY(store.read("preview-files").text.contains(R"("radius":"sm")"));
 }
 void inheritAndRecover(){
    QTemporaryDir dir; QVERIFY(dir.isValid());
    Gwf::StudioScopeSession session(dir.path(),GWF_PROFILE_MODULE);
    QVERIFY(session.reload());
    QVERIFY(session.selectScope("global"));
    QVERIFY(session.save(R"({"version":1,"radius":"lg"})"));
    QVERIFY(!session.useGlobal(true));
    QVERIFY(session.selectScope("preview-files"));
    QVERIFY(session.save(R"({"version":1,"radius":"sm"})"));
    ProfileStore store(dir.path(),GWF_PROFILE_MODULE);
    const auto global=store.read("global");
    const auto initial=store.read("preview-files");
    QVERIFY(!session.useGlobal(false));
    QCOMPARE(store.read("preview-files").revision,initial.revision);
    // A stale session may not retire another writer's override.
    auto latest=store.save("preview-files",R"({"version":1,"radius":"md"})",initial.revision);
    QCOMPARE(latest.status,QString("ok"));
    QVERIFY(!session.useGlobal(true));
    QCOMPARE(session.status(),QString("conflict"));
    QCOMPARE(store.read("preview-files").revision,latest.revision);
    QVERIFY(session.reload());
    // A corrupt global must not cause loss of a valid app override.
    QFile gf(dir.filePath("global.json")); QVERIFY(gf.open(QIODevice::WriteOnly|QIODevice::Truncate));
    QCOMPARE(gf.write("broken"),qint64(6)); gf.close();
    QVERIFY(!session.useGlobal(true));
    QCOMPARE(store.read("preview-files").revision,latest.revision);
    QVERIFY(gf.open(QIODevice::WriteOnly|QIODevice::Truncate)); QCOMPARE(gf.write(global.text.toUtf8()),qint64(global.text.toUtf8().size())); gf.close();
    QVERIFY(session.reload());
    QQmlEngine engine;
    QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_STUDIO_WINDOW));
    QFile tokens(GWF_TOKENS); QVERIFY(tokens.open(QIODevice::ReadOnly));
    QScopedPointer<QObject> root(component.createWithInitialProperties({
        {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&session))},
        {"designTokens",QJsonDocument::fromJson(tokens.readAll()).toVariant()},
        {"scopeManagement",true}
    }));
    QVERIFY2(root,qPrintable(component.errorString()));
    auto *editor=root->findChild<QObject*>("studioEditor"); QVERIFY(editor);
    QVERIFY(invoke(editor,"editField","radius","xl"));
    QVERIFY(!invoke(editor,"useGlobal",true));
    QVERIFY(invoke(editor,"revertDraft"));
    QVERIFY(!invoke(editor,"useGlobal",false));
    QVERIFY(invoke(editor,"useGlobal",true));
    QCOMPARE(session.source(),QString("global"));
    QCOMPARE(store.read("preview-files").status,QString("missing"));
    QCOMPARE(store.read("global").revision,global.revision);
    QVERIFY(editor->property("draftText").toString().contains(R"("radius":"lg")"));
    QVERIFY(!editor->property("dirty").toBool());
    QVERIFY(session.recoveryName().startsWith(".retired-preview-files-"));
    QFile backup(dir.filePath(session.recoveryName())); QVERIFY(backup.open(QIODevice::ReadOnly));
    QCOMPARE(backup.readAll(),latest.text.toUtf8());
    QCOMPARE(backup.permissions() & (QFileDevice::ReadGroup|QFileDevice::WriteGroup|QFileDevice::ReadOther|QFileDevice::WriteOther),QFileDevice::Permissions{});
    QVERIFY(!session.useGlobal(true));
    auto next=store.save("global",R"({"version":1,"radius":"xl"})",global.revision);
    QCOMPARE(next.status,QString("ok"));
    QVERIFY(session.reload());
    QVERIFY(session.profileText().contains(R"("radius":"xl")"));
 }
 void recoveryManager(){
    QTemporaryDir dir; QVERIFY(dir.isValid());
    Gwf::StudioScopeSession session(dir.path(),GWF_PROFILE_MODULE);
    QVERIFY(session.reload()); QVERIFY(session.selectScope("preview-files"));
    QVERIFY(session.save(R"({"version":1,"radius":"sm"})"));
    QVERIFY(session.useGlobal(true));
    const auto name=session.recoveryName();
    ProfileStore store(dir.path(),GWF_PROFILE_MODULE);
    const auto listing=store.listRecovery("preview-files");
    QCOMPARE(listing.status,QString("ok")); QCOMPARE(listing.entries.size(),1);
    const auto retired=listing.entries.first();
    QCOMPARE(retired.recoveryName,name);
    QCOMPARE(store.listRecovery("preview-gallery").entries.size(),0);
    QCOMPARE(store.restoreRecovery("preview-gallery",name,retired.revision,"missing").status,QString("invalid"));
    QCOMPARE(store.restoreRecovery("preview-files","../outside",retired.revision,"missing").status,QString("invalid"));
    QCOMPARE(store.restoreRecovery("preview-files",name,"stale","missing").status,QString("conflict"));
    auto g=store.save("global",R"({"version":1,"radius":"lg"})","missing");
    QCOMPARE(g.status,QString("ok"));
    QVERIFY(!session.restoreRecovery(name,retired.revision,true));
    QCOMPARE(session.status(),QString("conflict"));
    QCOMPARE(store.read("preview-files").status,QString("missing"));
    QVERIFY(session.reload());
    const auto unsafeName=QString(".retired-preview-files-00000000-0000-0000-0000-000000000001.json");
    QVERIFY(QFile::link(dir.filePath(name),dir.filePath(unsafeName)));
    auto withUnsafe=store.listRecovery("preview-files");
    QCOMPARE(withUnsafe.status,QString("ok")); QCOMPARE(withUnsafe.entries.size(),1); QCOMPARE(withUnsafe.rejected,1);
    QCOMPARE(store.restoreRecovery("preview-files",unsafeName,retired.revision,g.revision).status,QString("unsafe"));
    QQmlEngine engine;
    QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_STUDIO_WINDOW));
    QFile tokens(GWF_TOKENS); QVERIFY(tokens.open(QIODevice::ReadOnly));
    QScopedPointer<QObject> root(component.createWithInitialProperties({
        {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&session))},
        {"designTokens",QJsonDocument::fromJson(tokens.readAll()).toVariant()},
        {"scopeManagement",true}
    }));
    QVERIFY2(root,qPrintable(component.errorString()));
    auto *editor=root->findChild<QObject*>("studioEditor"); QVERIFY(editor);
    auto *window=qobject_cast<QQuickWindow*>(root.data()); QVERIFY(window); window->showNormal();
    QVERIFY(invoke(editor,"reviewRecovery"));
    auto *dialog=root->findChild<QObject*>("studioRecoveryDialog"); QVERIFY(dialog);
    QTRY_VERIFY(dialog->property("visible").toBool());
    QVERIFY(invoke(editor,"editField","radius","xl"));
    QVariant out;
    auto restore=[&](bool confirmed){
        return QMetaObject::invokeMethod(editor,"restoreRetired",Q_RETURN_ARG(QVariant,out),Q_ARG(QVariant,QVariant(name)),Q_ARG(QVariant,QVariant(retired.revision)),Q_ARG(QVariant,QVariant(confirmed))) && out.toBool();
    };
    QVERIFY(!restore(true)); QVERIFY(invoke(editor,"revertDraft"));
    QVERIFY(!restore(false)); QVERIFY(restore(true));
    QCOMPARE(session.source(),QString("application"));
    QVERIFY(editor->property("draftText").toString().contains(R"("radius":"sm")"));
    QCOMPARE(store.read("global").revision,g.revision);
    QCOMPARE(store.listRecovery("preview-files").entries.first().revision,retired.revision);
    QCOMPARE(store.restoreRecovery("preview-files",name,retired.revision,g.revision).status,QString("conflict"));
    QVERIFY(!restore(true));
 }
 void applicationRegistry(){
    QTemporaryDir dir, launchers, second; QVERIFY(dir.isValid() && launchers.isValid() && second.isValid());
    auto make=[&](const QString &path){
        QFile file(path);
        if(!file.open(QIODevice::WriteOnly)) return false;
        // Deliberately untrusted, not parsed or launched.
        return file.write("Exec=not-a-real-command\\n")>0;
    };
    QVERIFY(make(launchers.filePath("com.goreecloud.files.desktop")));
    QVERIFY(make(second.filePath("com.goreecloud.files.desktop")));
    QVERIFY(make(launchers.filePath("com.goreecloud.Index.desktop")));
    QVERIFY(make(launchers.filePath("unregistered.desktop")));
    QVERIFY(QFile::link(launchers.filePath("unregistered.desktop"),launchers.filePath("goreecloud-uninstaller.desktop")));
    QVERIFY(QDir(launchers.path()).mkdir("com.goreecloud.Terminal.desktop"));
    Gwf::StudioScopeSession session(dir.path(),GWF_PROFILE_MODULE);
    QVERIFY(session.reload());
    session.inspectLaunchers({launchers.path(),second.path(),launchers.path()});
    const auto rows=session.applicationCatalog();
    QCOMPARE(rows.size(),9);
    QMap<QString,QVariantMap> byId;
    for(const auto &row:rows){
        const auto m=row.toMap();
        QVERIFY(!m.value("productionQualified").toBool());
        byId.insert(m.value("id").toString(),m);
    }
    QCOMPARE(byId.value("files").value("observation").toString(),QString("multiple-launchers"));
    QCOMPARE(byId.value("index").value("observation").toString(),QString("launcher-present"));
    QCOMPARE(byId.value("uninstaller").value("observation").toString(),QString("unsafe-launcher"));
    QCOMPARE(byId.value("terminal").value("observation").toString(),QString("unsafe-launcher"));
    QCOMPARE(byId.value("gallery").value("observation").toString(),QString("preview-only"));
    QCOMPARE(byId.value("ai").value("observation").toString(),QString("not-observed"));
    QVERIFY(!byId.contains("unregistered"));
    QVERIFY(!session.selectScope("index"));
    QVERIFY(!session.selectScope("files"));
    QVERIFY(!session.selectScope("com.goreecloud.files.desktop"));
    QVERIFY(session.selectScope("preview-files"));
    QVERIFY(session.save(R"({"version":1,"radius":"lg"})"));
    ProfileStore store(dir.path(),GWF_PROFILE_MODULE);
    QCOMPARE(store.read("files").status,QString("missing"));
    QCOMPARE(store.read("index").status,QString("missing"));
    QQmlEngine engine;
    QQmlComponent component(&engine,QUrl::fromLocalFile(GWF_STUDIO_WINDOW));
    QFile tokens(GWF_TOKENS); QVERIFY(tokens.open(QIODevice::ReadOnly));
    QScopedPointer<QObject> root(component.createWithInitialProperties({
        {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&session))},
        {"designTokens",QJsonDocument::fromJson(tokens.readAll()).toVariant()},
        {"scopeManagement",true}
    }));
    QVERIFY2(root,qPrintable(component.errorString()));
    auto *editor=root->findChild<QObject*>("studioEditor"); QVERIFY(editor);
    auto *window=qobject_cast<QQuickWindow*>(root.data()); QVERIFY(window); window->showNormal();
    QVERIFY(invoke(editor,"reviewApplications"));
    auto *dialog=root->findChild<QObject*>("studioRegistryDialog"); QVERIFY(dialog);
    QTRY_VERIFY(dialog->property("visible").toBool());
    QCOMPARE(session.scope(),QString("preview-files"));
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
