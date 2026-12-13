#pragma once
#include <QJSEngine>
#include <QString>
#include <QByteArray>
#include <QList>

namespace Gwf {
struct ProfileResult {
    QString status;
    QString revision;
    QString text;
    QString source;
    QString recoveryName;
};
struct RecoveryListing {
    QString status;
    QList<ProfileResult> entries;
    int rejected=0;
};
// Host supplies a trusted, existing, owner-only directory on a local Linux filesystem.
// One instance per owning Qt thread. No QML/network exposure or path from profile JSON.
class ProfileStore {
public:
    ProfileStore(QString privateRoot, const QString &reviewedModule);
    ProfileResult read(const QString &scope);
    ProfileResult readEffective(const QString &app);
    ProfileResult save(const QString &scope, const QString &text, const QString &expectedRevision, const QString &expectedGlobalRevision = {});
    ProfileResult retireOverride(const QString &app, const QString &expectedRevision);
    RecoveryListing listRecovery(const QString &app);
    ProfileResult restoreRecovery(const QString &app, const QString &name, const QString &expectedRecoveryRevision, const QString &expectedGlobalRevision);
    ProfileResult reset(const QString &scope, const QString &expectedRevision);
private:
    QString root;
    QJSEngine engine;
    QJSValue parser;
    QByteArray canonical(const QString &text);
    ProfileResult writeLocked(int directory,const QString &name,const QByteArray &bytes,bool noReplace);
    ProfileResult readLocked(int directory, const QString &name);
};
}
