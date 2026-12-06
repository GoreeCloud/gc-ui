// Offline Qt SVG rendering fixture. Only generated, hash-verified native assets.
#include <QGuiApplication>
#include <QCryptographicHash>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QImage>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QPainter>
#include <QRegularExpression>
#include <QSet>
#include <QSvgRenderer>
#include <QTextStream>

int main(int argc,char **argv) {
    QGuiApplication app(argc,argv);
    QTextStream log(stdout), err(stderr);
    if(argc!=3) { err<<"Usage: gc-qt-glyph-audit EXPORT NEW_OUTPUT\n"; return 2; }
    const QDir source(QString::fromLocal8Bit(argv[1]));
    const QString dest=QString::fromLocal8Bit(argv[2]);
    QFile manifest(source.filePath("manifest.json"));
    if(!manifest.open(QIODevice::ReadOnly) || manifest.size()>2*1024*1024) return 2;
    const auto doc=QJsonDocument::fromJson(manifest.readAll()).object();
    const auto icons=doc.value("icons").toArray();
    const auto hashes=doc.value("sha256").toObject();
    if(icons.isEmpty() || icons.size()!=doc.value("count").toInt() || icons.size()>2000) return 2;
    const QRegularExpression safe("^[a-z][A-Za-z0-9]*$");
    QSet<QString> names;
    // Validate the entire input before rendering. Never overwrite existing output.
    for(const auto &value:icons) {
        const auto item=value.toObject();
        const auto name=item.value("name").toString();
        const auto rel="svg/gc-"+name+".svg";
        if(!safe.match(name).hasMatch() || names.contains(name) || item.value("svg").toString()!=rel) return 2;
        names.insert(name);
        const QFileInfo info(source.filePath(rel));
        if(!info.isFile() || info.isSymLink() || info.size()>65536 ||
           !info.canonicalFilePath().startsWith(source.canonicalPath()+"/svg/")) return 2;
        QFile file(info.filePath());
        if(!file.open(QIODevice::ReadOnly)) return 2;
        const auto bytes=file.readAll();
        if(QString::fromLatin1(QCryptographicHash::hash(bytes,QCryptographicHash::Sha256).toHex())!=hashes.value(rel).toString()) return 2;
    }
    if(!QDir().mkdir(dest)) { err<<"Output must be a new directory\n";return 2; }
    int rendered=0,fail=0;
    QJsonArray findings;
    for(const auto &value:icons) {
        const auto item=value.toObject();
        const auto name=item.value("name").toString();
        const auto rel=item.value("svg").toString();
        QFile file(source.filePath(rel));
        if(!file.open(QIODevice::ReadOnly))return 2;
        const auto bytes=file.readAll();
        if(QString::fromLatin1(QCryptographicHash::hash(bytes,QCryptographicHash::Sha256).toHex())!=hashes.value(rel).toString())return 2;
        QSvgRenderer svg(bytes);
        if(!svg.isValid() || svg.viewBox()!=QRect(0,0,24,24) || svg.animated()) {
            findings.append(name+": invalid, animated or wrong viewbox");++fail;continue;
        }
        for(const int size:{16,24,32,96}) {
            QImage image(size,size,QImage::Format_ARGB32_Premultiplied);image.fill(Qt::transparent);
            QPainter painter(&image);painter.setRenderHint(QPainter::Antialiasing);
            svg.render(&painter,QRectF(0,0,size,size));painter.end();
            int visible=0;
            for(int y=0;y<size;++y)for(int x=0;x<size;++x)if(qAlpha(image.pixel(x,y))>32)++visible;
            if(visible<3 || !image.save(QDir(dest).filePath(name+"-"+QString::number(size)+".png"))) {
                findings.append(name+":"+QString::number(size)+": blank or failed output");++fail;
            } else ++rendered;
        }
    }
    QJsonObject result{{"qtVersion",QString::fromLatin1(qVersion())},{"glyphs",int(names.size())},{"rendered",rendered},{"failures",findings}};
    QFile report(QDir(dest).filePath("report.json"));
    if(!report.open(QIODevice::WriteOnly))return 2;
    report.write(QJsonDocument(result).toJson());
    log<<"Qt "<<qVersion()<<": "<<rendered<<" renders, "<<fail<<" failures\n";
    return fail?1:0;
}
