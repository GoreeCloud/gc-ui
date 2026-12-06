#pragma once
#include <QStringList>
#include <QVariantList>
namespace Gwf {
// Compiled preview registry. Launcher observations never authorize production writes.
class ApplicationRegistry {
public:
    static QStringList previewScopes();
    static QVariantList discover(const QStringList &trustedLauncherDirectories);
};
}
