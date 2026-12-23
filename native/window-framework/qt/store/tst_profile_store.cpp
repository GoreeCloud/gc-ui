#include "ProfileStore.h"
#include <QtTest>
#include <QTemporaryDir>
#include <QFile>
#include <QDir>
#include <fcntl.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <unistd.h>
using Gwf::ProfileStore;
class TestStore : public QObject {
 Q_OBJECT
 private slots:
 void persistenceAndIsolation(){
    QTemporaryDir dir; QVERIFY(dir.isValid());
    ProfileStore s(dir.path(),GWF_PROFILE_MODULE);
    QCOMPARE(s.readEffective("files").source,QString("defaults"));
    auto g=s.save("global",R"({"version":1,"radius":"lg"})","missing");
    QCOMPARE(g.status,QString("ok"));
    QCOMPARE(s.readEffective("files").source,QString("global"));
    auto a=s.save("files",R"({"version":1,"appearance":"dark","toolbar":false})","missing");
    QCOMPARE(a.status,QString("ok"));
    QCOMPARE(s.readEffective("files").source,QString("application"));
    QCOMPARE(s.readEffective("gallery").revision,g.revision);
    ProfileStore restarted(dir.path(),GWF_PROFILE_MODULE);
    QCOMPARE(restarted.read("files").revision,a.revision);
    QVERIFY(restarted.read("files").text.contains("\"appearance\":\"dark\""));
    QCOMPARE(restarted.save("files",R"({"version":1})","missing").status,QString("conflict"));
    auto reset=restarted.reset("files",a.revision);
    QCOMPARE(reset.status,QString("ok"));
    QVERIFY(reset.text.contains("\"appearance\":\"system\""));
    QCOMPARE(restarted.read("global").revision,g.revision);
 }
 void rejectsUnsafeAndInvalid(){
    QTemporaryDir dir; QVERIFY(dir.isValid());
    ProfileStore s(dir.path(),GWF_PROFILE_MODULE);
    for(const QString &key:QStringList{"../escape","/tmp/escape","a/b","Global",".","a\\b"})
      QCOMPARE(s.save(key,"{\"version\":1}","missing").status,QString("invalid"));
    QCOMPARE(s.save("files","{\"version\":1,\"version\":1}","missing").status,QString("invalid"));
    QCOMPARE(s.save("files","{\"version\":1,\"customChrome\":true}","missing").status,QString("invalid"));
    const auto target=dir.filePath("target");
    QFile f(target); QVERIFY(f.open(QIODevice::WriteOnly)); QCOMPARE(f.write("sentinel"),qint64(8)); f.close();
    const auto linkPath=dir.filePath("app-files.json");
    QVERIFY(QFile::link(target,linkPath));
    QCOMPARE(s.read("files").status,QString("unsafe"));
    QCOMPARE(s.save("files","{\"version\":1}","missing").status,QString("unsafe"));
    QVERIFY(QFile::remove(linkPath));
    QVERIFY(::link(QFile::encodeName(target).constData(),QFile::encodeName(linkPath).constData())==0);
    QCOMPARE(s.read("files").status,QString("unsafe"));
    QVERIFY(QFile::remove(linkPath));
    QVERIFY(::mkfifo(QFile::encodeName(linkPath).constData(),0600)==0);
    QCOMPARE(s.read("files").status,QString("unsafe"));
    QVERIFY(QFile::remove(linkPath));
    QVERIFY(f.open(QIODevice::ReadOnly)); QCOMPARE(f.readAll(),QByteArray("sentinel"));
 }
 void corruptAndPermissions(){
    QTemporaryDir dir; QVERIFY(dir.isValid());
    ProfileStore s(dir.path(),GWF_PROFILE_MODULE);
    QFile f(dir.filePath("app-files.json")); QVERIFY(f.open(QIODevice::WriteOnly));
    QVERIFY(f.setPermissions(QFileDevice::ReadOwner|QFileDevice::WriteOwner));
    f.write("corrupt"); f.close();
    QCOMPARE(s.readEffective("files").status,QString("invalid"));
    QCOMPARE(s.reset("files","missing").status,QString("invalid"));
    QVERIFY(f.open(QIODevice::ReadOnly)); QCOMPARE(f.readAll(),QByteArray("corrupt")); f.close();
    QVERIFY(f.setPermissions(QFileDevice::ReadOwner|QFileDevice::WriteOwner|QFileDevice::ReadOther));
    QCOMPARE(s.read("files").status,QString("unsafe"));
    QVERIFY(f.setPermissions(QFileDevice::ReadOwner|QFileDevice::WriteOwner));
    QVERIFY(f.open(QIODevice::WriteOnly|QIODevice::Truncate)); f.write(QByteArray(4097,'a')); f.close();
    QCOMPARE(s.read("files").status,QString("unsafe"));
 }
 void lockContention(){
    QTemporaryDir dir; QVERIFY(dir.isValid());
    ProfileStore s(dir.path(),GWF_PROFILE_MODULE);
    int fd=open(QFile::encodeName(dir.path()).constData(),O_DIRECTORY|O_RDONLY);
    QVERIFY(fd>=0); QVERIFY(flock(fd,LOCK_EX|LOCK_NB)==0);
    const auto r=s.save("files","{\"version\":1}","missing");
    close(fd);
    QCOMPARE(r.status,QString("busy"));
    QCOMPARE(s.read("files").status,QString("missing"));
    QVERIFY(QFile::setPermissions(dir.path(),QFileDevice::ReadOwner|QFileDevice::WriteOwner|QFileDevice::ExeOwner|QFileDevice::ReadOther));
    QCOMPARE(s.read("files").status,QString("unsafe"));
    QVERIFY(QFile::setPermissions(dir.path(),QFileDevice::ReadOwner|QFileDevice::WriteOwner|QFileDevice::ExeOwner));
 }
};
QTEST_GUILESS_MAIN(TestStore)
#include "tst_profile_store.moc"
