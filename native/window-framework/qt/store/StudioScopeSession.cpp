#include "StudioScopeSession.h"
namespace Gwf {
StudioScopeSession::StudioScopeSession(QString root,QString module,QObject *parent)
    :QObject(parent),store(std::move(root),module){}
void StudioScopeSession::inspectLaunchers(const QStringList &directories){
    catalog=ApplicationRegistry::discover(directories);
    emit changed();
}
ProfileResult StudioScopeSession::load(const QString &scope){
    if(scope!="global") return store.readEffective(scope);
    auto r=store.read("global");
    if(r.status=="missing") return {"ok","missing",QStringLiteral("{\"version\":1}"),"defaults"};
    if(r.status=="ok") r.source="global";
    return r;
}
void StudioScopeSession::adopt(const QString &scope,const ProfileResult &r){
    active=scope; text=r.text; origin=r.source; state="ok"; recovery=r.recoveryName;
    const bool own=scope=="global" || r.source=="application";
    revision=own?r.revision:QStringLiteral("missing");
    inheritedRevision=own?QString():r.revision;
    writable=true;
    emit changed();
}
bool StudioScopeSession::selectScope(const QString &scope){
    if(!scopes().contains(scope)) return false;
    if(scope==active) return true;
    const auto r=load(scope);
    // Failed switch must not replace the original scope or baseline.
    if(r.status!="ok") return false;
    adopt(scope,r); return true;
}
bool StudioScopeSession::reload(){
    const auto r=load(active);
    if(r.status=="ok"){adopt(active,r); return true;}
    state=r.status; writable=false; emit changed(); return false;
}
bool StudioScopeSession::save(const QString &candidate){
    if(!writable) return false;
    auto r=store.save(active,candidate,revision,inheritedRevision);
    if(r.status=="ok"){
        r.source=active=="global"?"global":"application";
        adopt(active,r); return true;
    }
    // All failures require reload, including ambiguous invalid on-disk data.
    state=r.status; writable=false;
    emit changed(); return false;
}
bool StudioScopeSession::useGlobal(bool confirmed){
    if(!confirmed || !writable || active=="global" || origin!="application") return false;
    auto r=store.retireOverride(active,revision);
    if(r.status=="ok"){adopt(active,r); return true;}
    state=r.status; writable=false; recovery=r.recoveryName;
    emit changed(); return false;
}
QVariantMap StudioScopeSession::recoveryEntries(){
    if(active=="global") return {{"status","invalid"},{"entries",QVariantList{}},{"rejected",0}};
    const auto list=store.listRecovery(active);
    QVariantList entries;
    for(const auto &r:list.entries) entries.append(QVariantMap{{"name",r.recoveryName},{"revision",r.revision},{"text",r.text}});
    return {{"status",list.status},{"entries",entries},{"rejected",list.rejected}};
}
bool StudioScopeSession::restoreRecovery(const QString &name,const QString &expectedRevision,bool confirmed){
    if(!confirmed || !writable || active=="global" || origin=="application") return false;
    auto r=store.restoreRecovery(active,name,expectedRevision,inheritedRevision);
    if(r.status=="ok"){adopt(active,r);return true;}
    state=r.status;writable=false;emit changed();return false;
}
}
