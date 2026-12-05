#pragma once
#include "ProfileStore.h"
#include <QObject>
namespace Gwf {
// A fixed, trusted application scope. Never accepts paths or app IDs from QML.
// Keep on the owning GUI thread; host must supply a reviewed module and private root.
class ProfileSession final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QString profileText READ profileText NOTIFY changed)
    Q_PROPERTY(QString status READ status NOTIFY changed)
    Q_PROPERTY(QString source READ source NOTIFY changed)
    Q_PROPERTY(bool ready READ ready NOTIFY changed)
public:
    ProfileSession(QString root, QString module, QString app, QObject *parent=nullptr);
    QString profileText() const { return text; }
    QString status() const { return state; }
    QString source() const { return origin; }
    bool ready() const { return writable; }
    Q_INVOKABLE bool reload();
    Q_INVOKABLE bool save(const QString &candidate);
    Q_INVOKABLE bool reset();
signals:
    void changed();
private:
    bool accept(const ProfileResult &result, bool loading);
    ProfileStore store;
    const QString app;
    QString text = QStringLiteral("{\"version\":1}");
    QString state = QStringLiteral("not-loaded");
    QString origin;
    QString revision, inheritedRevision;
    bool writable = false;
};
}
