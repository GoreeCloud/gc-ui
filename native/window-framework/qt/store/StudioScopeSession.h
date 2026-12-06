#pragma once
#include "ProfileStore.h"
#include "ApplicationRegistry.h"
#include <QObject>
#include <QStringList>
#include <QVariantMap>
namespace Gwf {
// Developer-preview authority only. Read-only launcher observations grant no live scope.
class StudioScopeSession final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QStringList scopes READ scopes CONSTANT)
    Q_PROPERTY(QVariantList applicationCatalog READ applicationCatalog NOTIFY changed)
    Q_PROPERTY(QString scope READ scope NOTIFY changed)
    Q_PROPERTY(QString profileText READ profileText NOTIFY changed)
    Q_PROPERTY(QString source READ source NOTIFY changed)
    Q_PROPERTY(QString status READ status NOTIFY changed)
    Q_PROPERTY(QString recoveryName READ recoveryName NOTIFY changed)
    Q_PROPERTY(bool ready READ ready NOTIFY changed)
public:
    StudioScopeSession(QString root, QString module, QObject *parent=nullptr);
    QStringList scopes() const { return ApplicationRegistry::previewScopes(); }
    QVariantList applicationCatalog() const { return catalog; }
    // Trusted host only; never exposed as a QML invokable.
    void inspectLaunchers(const QStringList &directories);
    QString scope() const { return active; }
    QString profileText() const { return text; }
    QString source() const { return origin; }
    QString status() const { return state; }
    QString recoveryName() const { return recovery; }
    bool ready() const { return writable; }
    Q_INVOKABLE bool selectScope(const QString &scope);
    Q_INVOKABLE bool reload();
    Q_INVOKABLE bool save(const QString &candidate);
    Q_INVOKABLE bool useGlobal(bool confirmed);
    Q_INVOKABLE QVariantMap recoveryEntries();
    Q_INVOKABLE bool restoreRecovery(const QString &name,const QString &expectedRevision,bool confirmed);
signals:
    void changed();
private:
    ProfileStore store;
    QVariantList catalog=ApplicationRegistry::discover({});
    QString active="window-studio-preview";
    QString text=QStringLiteral("{\"version\":1}");
    QString origin, state="not-loaded", revision, inheritedRevision, recovery;
    bool writable=false;
    ProfileResult load(const QString &scope);
    void adopt(const QString &scope,const ProfileResult &r);
};
}
