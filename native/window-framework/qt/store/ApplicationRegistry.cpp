#include "ApplicationRegistry.h"
#include <QDir>
#include <QFileInfo>
#include <QSet>
#include <QVariantMap>

namespace Gwf {
namespace {
struct Entry { const char *id; const char *name; const char *desktop; const char *preview; };
// Exact observed launcher basenames. No inference from Exec, Name or arbitrary desktop files.
// Gallery and Studio are editor fixtures, not observed installed desktop entries.
constexpr Entry catalog[]={
    {"files","GoreeCloud Files","com.goreecloud.files.desktop","preview-files"},
    {"gallery","GoreeCloud Gallery","","preview-gallery"},
    {"index","GoreeCloud Index","com.goreecloud.Index.desktop",""},
    {"system-manager","GoreeCloud System Manager","com.goreecloud.systemmanager.desktop",""},
    {"uninstaller","GoreeCloud Uninstaller","goreecloud-uninstaller.desktop",""},
    {"terminal","GoreeCloud Terminal","com.goreecloud.Terminal.desktop",""},
    {"notify","GoreeCloud Notify","goreecloud-notify.desktop",""},
    {"ai","GoreeCloud AI","com.goreecloud.ai.desktop",""},
    {"window-studio","GoreeCloud Window Studio","","window-studio-preview"}
};
}
QStringList ApplicationRegistry::previewScopes(){
    QStringList out{"global"};
    for(const auto &e:catalog) if(*e.preview) out.append(QString::fromLatin1(e.preview));
    return out;
}
QVariantList ApplicationRegistry::discover(const QStringList &trustedLauncherDirectories){
    QSet<QString> roots;
    for(const auto &root:trustedLauncherDirectories){
        if(!QDir::isAbsolutePath(root)) continue;
        const QFileInfo info(root);
        if(!info.isDir() || info.isSymLink()) continue;
        const auto canonical=info.canonicalFilePath();
        if(!canonical.isEmpty()) roots.insert(canonical);
        if(roots.size()>=16) break;
    }
    QVariantList out;
    for(const auto &e:catalog){
        int present=0;
        bool unsafe=false;
        if(*e.desktop){
            for(const auto &root:roots){
                const QFileInfo file(QDir(root).filePath(QString::fromLatin1(e.desktop)));
                if(file.isSymLink() || (file.exists() && !file.isFile())) {unsafe=true; continue;}
                if(file.isFile()) ++present;
            }
        }
        const QString observed=!*e.desktop ? "preview-only" :
            unsafe ? "unsafe-launcher" : present>1 ? "multiple-launchers" :
            present==1 ? "launcher-present" : "not-observed";
        out.append(QVariantMap{
            {"id",QString::fromLatin1(e.id)},{"name",QString::fromLatin1(e.name)},
            {"launcherId",QString::fromLatin1(e.desktop)},{"previewScope",QString::fromLatin1(e.preview)},
            {"observation",observed},{"productionQualified",false}
        });
    }
    return out;
}
}
