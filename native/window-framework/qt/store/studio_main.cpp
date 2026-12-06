#include "StudioScopeSession.h"
#include <QGuiApplication>
#include <QQmlApplicationEngine>
#include <QCommandLineParser>
#include <QTemporaryDir>
#include <QFile>
#include <QJsonDocument>
#include <QTimer>
#include <QQuickWindow>
#include <QDir>
#include <QStandardPaths>
#include <QDebug>
#include <memory>
#include <sys/stat.h>
#include <unistd.h>
#include <cerrno>

int main(int argc,char **argv) {
    QGuiApplication app(argc,argv);
    app.setApplicationName("GoreeCloud Window Studio Preview");
    QCommandLineParser cli;
    cli.setApplicationDescription("Experimental dedicated local preview; no production profiles.");
    cli.addHelpOption();
    QCommandLineOption rootOption("profile-root","Existing trusted owner-only preview directory, not an application profile directory.","directory");
    QCommandLineOption smoke("smoke-test","Start the temporary preview and exit after startup verification.");
    cli.addOption(rootOption); cli.addOption(smoke); cli.process(app);
    if (!cli.positionalArguments().isEmpty() || (cli.isSet(smoke) && cli.isSet(rootOption))) return 2;
    std::unique_ptr<QTemporaryDir> temporary;
    QString root;
    if (cli.isSet(rootOption)) {
        root=cli.value(rootOption);
        struct stat st{};
        if(!QDir::isAbsolutePath(root) || lstat(QFile::encodeName(root).constData(),&st)!=0 ||
            !S_ISDIR(st.st_mode) || st.st_uid!=geteuid() || (st.st_mode&07777)!=0700) {
            qCritical("Unsafe preview root"); return 2;
        }
        // Never use the supplied parent directly for global/application profiles.
        root=QDir(root).filePath("window-studio-multiscope-preview-v1");
        const auto child=QFile::encodeName(root);
        if ((mkdir(child.constData(),0700)!=0 && errno!=EEXIST) ||
            lstat(child.constData(),&st)!=0 || !S_ISDIR(st.st_mode) ||
            st.st_uid!=geteuid() || (st.st_mode&07777)!=0700) {
            qCritical("Unsafe preview namespace"); return 2;
        }
    } else {
        temporary=std::make_unique<QTemporaryDir>();
        if(!temporary->isValid()) return 2;
        root=temporary->path();
    }
    Gwf::StudioScopeSession session(root,GWF_PROFILE_MODULE);
    if(!cli.isSet(smoke)) session.inspectLaunchers(QStandardPaths::standardLocations(QStandardPaths::ApplicationsLocation));
    if(!session.reload()) { qCritical("Preview profile unavailable"); return 3; }
    QFile tokens(GWF_TOKENS);
    if(!tokens.open(QIODevice::ReadOnly) || tokens.size()>1048576) return 4;
    auto design=QJsonDocument::fromJson(tokens.readAll());
    if(!design.isObject()) return 4;
    QQmlApplicationEngine engine;
    engine.setInitialProperties({
        {"preferenceSession",QVariant::fromValue(static_cast<QObject*>(&session))},
        {"designTokens",design.toVariant()},
        {"temporarySession",bool(temporary)},
        {"scopeManagement",true}
    });
    engine.load(QUrl::fromLocalFile(GWF_STUDIO_WINDOW));
    if(engine.rootObjects().size()!=1) return 5;
    auto *window=qobject_cast<QQuickWindow*>(engine.rootObjects().first());
    if(!window || !window->findChild<QObject*>("studioEditor")) return 5;
    window->showNormal();
    if(cli.isSet(smoke)) QTimer::singleShot(0,&app,[&]{
        app.exit(window->isVisible() && session.ready() && !window->property("hasUnsavedChanges").toBool() ? 0 : 6);
    });
    return app.exec();
}
