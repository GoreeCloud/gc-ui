#include "ProfileSession.h"
#include <QRegularExpression>
namespace Gwf {
ProfileSession::ProfileSession(QString root,QString module,QString appId,QObject *parent)
    : QObject(parent), store(std::move(root),module), app(std::move(appId)) {}
bool ProfileSession::accept(const ProfileResult &r,bool loading){
    state=r.status;
    if(r.status=="ok"){
        text=r.text;
        origin=loading ? r.source : QStringLiteral("application");
        revision=(origin=="application") ? r.revision : QStringLiteral("missing");
        inheritedRevision=(origin=="application") ? QString() : r.revision;
        writable=true;
    } else if(r.status!="invalid" || loading){
        // Invalid save text is harmless; other failures require explicit reload.
        writable=false;
    }
    emit changed();
    return r.status=="ok";
}
bool ProfileSession::reload(){
    if(app=="global" || !QRegularExpression(QStringLiteral("\\A[a-z][a-z0-9-]{0,62}\\z")).match(app).hasMatch()){
        return accept({QStringLiteral("invalid"),{},{},{}},true);
    }
    return accept(store.readEffective(app),true);
}
bool ProfileSession::save(const QString &candidate){
    if(!writable) return false;
    return accept(store.save(app,candidate,revision,inheritedRevision),false);
}
bool ProfileSession::reset(){
    if(!writable) return false;
    // Explicit factory defaults for this app only, not removal/inheritance.
    return save(QStringLiteral("{\"version\":1}"));
}
}
