#include "ProfileStore.h"
#include <QCryptographicHash>
#include <QFile>
#include <QRegularExpression>
#include <QStringDecoder>
#include <QUuid>
#include <QDir>
#include <fcntl.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <unistd.h>
#include <cerrno>
#include <cstdio>
#include <linux/fs.h>

namespace Gwf {
namespace {
struct Fd {
    int value;
    explicit Fd(int v):value(v){}
    ~Fd(){ if(value>=0) ::close(value); }
    Fd(const Fd&)=delete;
    Fd& operator=(const Fd&)=delete;
};
ProfileResult result(const QString &status){ return {status,{},{},{}}; }
QString nameFor(const QString &scope){
    if(scope=="global") return "global.json";
    static const QRegularExpression valid(R"(\A[a-z][a-z0-9-]{0,62}\z)");
    if(!valid.match(scope).hasMatch()) return {};
    return "app-"+scope+".json";
}
bool privateEntry(int fd, bool directory){
    struct stat st{};
    if(fstat(fd,&st)!=0 || st.st_uid!=geteuid()) return false;
    if(directory) return S_ISDIR(st.st_mode) && (st.st_mode&07777)==0700;
    return S_ISREG(st.st_mode) && st.st_nlink==1 && (st.st_mode&07777)==0600 && st.st_size<=4096;
}
QString lockDirectory(int fd){
    if(fd<0 || !privateEntry(fd,true)) return "unsafe";
    if(flock(fd,LOCK_EX|LOCK_NB)!=0) return (errno==EWOULDBLOCK || errno==EAGAIN) ? "busy" : "io";
    return "ok";
}
QString revision(const QByteArray &bytes){
    return QString::fromLatin1(QCryptographicHash::hash(bytes,QCryptographicHash::Sha256).toHex());
}
bool writeAll(int fd, const QByteArray &bytes){
    qsizetype offset=0;
    while(offset<bytes.size()){
        const auto n=::write(fd,bytes.constData()+offset,size_t(bytes.size()-offset));
        if(n<0 && errno==EINTR) continue;
        if(n<=0) return false;
        offset+=n;
    }
    return true;
}
}
ProfileStore::ProfileStore(QString privateRoot,const QString &reviewedModule):root(std::move(privateRoot)){
    if(!QDir::isAbsolutePath(root)) root.clear();
    const auto module=engine.importModule(reviewedModule);
    parser=module.property("parseWindowProfile");
}
QByteArray ProfileStore::canonical(const QString &text){
    if(!parser.isCallable() || text.size()>4096) return {};
    auto value=parser.call({QJSValue(text)});
    if(value.isError() || !value.isObject()) return {};
    auto json=engine.globalObject().property("JSON");
    auto encoded=json.property("stringify").callWithInstance(json,{value});
    if(!encoded.isString()) return {};
    auto bytes=encoded.toString().toUtf8();
    return bytes.size()>4096 ? QByteArray{} : bytes;
}
ProfileResult ProfileStore::readLocked(int directory,const QString &name){
    const auto path=name.toLatin1();
    Fd file(openat(directory,path.constData(),O_RDONLY|O_CLOEXEC|O_NOFOLLOW|O_NONBLOCK));
    if(file.value<0){
        if(errno==ENOENT) return {"missing","missing",{},{}};
        return result(errno==ELOOP ? "unsafe" : "io");
    }
    if(!privateEntry(file.value,false)) return result("unsafe");
    QByteArray bytes;
    char chunk[1024];
    for(;;){
        const auto count=::read(file.value,chunk,sizeof chunk);
        if(count<0 && errno==EINTR) continue;
        if(count<0) return result("io");
        if(count==0) break;
        bytes.append(chunk,count);
        if(bytes.size()>4096) return result("unsafe");
    }
    QStringDecoder decode(QStringDecoder::Utf8);
    const QString text=decode(bytes);
    if(decode.hasError() || canonical(text).isEmpty()) return result("invalid");
    return {"ok",revision(bytes),text,{}};
}
ProfileResult ProfileStore::read(const QString &scope){
    const auto name=nameFor(scope);
    if(name.isEmpty() || !parser.isCallable()) return result("invalid");
    Fd dir(open(QFile::encodeName(root).constData(),O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW));
    const auto locked=lockDirectory(dir.value);
    if(locked!="ok") return result(locked);
    return readLocked(dir.value,name);
}
ProfileResult ProfileStore::readEffective(const QString &app){
    const auto name=nameFor(app);
    if(app=="global" || name.isEmpty() || !parser.isCallable()) return result("invalid");
    Fd dir(open(QFile::encodeName(root).constData(),O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW));
    const auto locked=lockDirectory(dir.value);
    if(locked!="ok") return result(locked);
    auto local=readLocked(dir.value,name);
    if(local.status!="missing"){local.source="application"; return local;}
    auto global=readLocked(dir.value,"global.json");
    if(global.status!="missing"){global.source="global"; return global;}
    return {"ok","missing",QString::fromUtf8(canonical("{\"version\":1}")),"defaults"};
}
ProfileResult ProfileStore::save(const QString &scope,const QString &text,const QString &expectedRevision,const QString &expectedGlobalRevision){
    const auto name=nameFor(scope);
    const auto bytes=canonical(text);
    if(name.isEmpty() || bytes.isEmpty() || expectedRevision.isEmpty()) return result("invalid");
    Fd dir(open(QFile::encodeName(root).constData(),O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW));
    const auto locked=lockDirectory(dir.value);
    if(locked!="ok") return result(locked);
    const auto prior=readLocked(dir.value,name);
    if(prior.status!="ok" && prior.status!="missing") return prior;
    if(prior.revision!=expectedRevision) return result("conflict");
    if(!expectedGlobalRevision.isEmpty()) {
        if(scope=="global" || expectedRevision!="missing") return result("invalid");
        const auto inherited=readLocked(dir.value,"global.json");
        if(inherited.status!="ok" && inherited.status!="missing") return inherited;
        if(inherited.revision!=expectedGlobalRevision) return result("conflict");
    }
    const auto tmp=(".profile-"+QUuid::createUuid().toString(QUuid::WithoutBraces)).toLatin1();
    Fd file(openat(dir.value,tmp.constData(),O_WRONLY|O_CREAT|O_EXCL|O_CLOEXEC|O_NOFOLLOW,0600));
    if(file.value<0) return result("io");
    if(fchmod(file.value,0600)!=0 || !writeAll(file.value,bytes) || fsync(file.value)!=0){
        unlinkat(dir.value,tmp.constData(),0);
        return result("io");
    }
    const auto target=name.toLatin1();
    if(renameat(dir.value,tmp.constData(),dir.value,target.constData())!=0){
        unlinkat(dir.value,tmp.constData(),0);
        return result("io");
    }
    if(fsync(dir.value)!=0) return result("uncertain");
    const auto after=readLocked(dir.value,name);
    if(after.status!="ok" || after.revision!=revision(bytes)) return result("uncertain");
    return after;
}
ProfileResult ProfileStore::retireOverride(const QString &app,const QString &expectedRevision){
    const auto name=nameFor(app);
    if(app=="global" || name.isEmpty() || expectedRevision.isEmpty() || expectedRevision=="missing" || !parser.isCallable()) return result("invalid");
    Fd dir(open(QFile::encodeName(root).constData(),O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW));
    const auto locked=lockDirectory(dir.value);
    if(locked!="ok") return result(locked);
    const auto prior=readLocked(dir.value,name);
    if(prior.status=="missing") return result("conflict");
    if(prior.status!="ok") return prior;
    if(prior.revision!=expectedRevision) return result("conflict");
    auto inherited=readLocked(dir.value,"global.json");
    if(inherited.status=="missing") inherited={"ok","missing",QString::fromUtf8(canonical("{\"version\":1}")),"defaults"};
    else if(inherited.status=="ok") inherited.source="global";
    else return inherited;
    // Atomic no-replace retirement; preserve the exact original bytes and mode.
    // Unsupported filesystem/kernel operation fails closed, not unlink fallback.
    const auto backup=".retired-"+app+"-"+QUuid::createUuid().toString(QUuid::WithoutBraces)+".json";
    const auto target=name.toLatin1(), recovery=backup.toLatin1();
    if(renameat2(dir.value,target.constData(),dir.value,recovery.constData(),RENAME_NOREPLACE)!=0)
        return result("io");
    if(fsync(dir.value)!=0) return {"uncertain",{},{},{},backup};
    const auto moved=readLocked(dir.value,backup);
    if(moved.status!="ok" || moved.revision!=prior.revision || readLocked(dir.value,name).status!="missing")
        return {"uncertain",{},{},{},backup};
    inherited.recoveryName=backup;
    return inherited;
}
ProfileResult ProfileStore::reset(const QString &scope,const QString &expectedRevision){
    return save(scope,"{\"version\":1}",expectedRevision);
}
}
