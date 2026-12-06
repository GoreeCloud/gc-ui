#pragma once
#include <QObject>
#include <QPointer>
#include <QWindow>
#include <QThread>
namespace Gwf {
// Host-only one-time binding. The QML interface exposes no target selection,
// arbitrary geometry writes, window handles, or cross-window operations.
class SystemGeometryAdapter final : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool ready READ ready NOTIFY readyChanged)
public:
    using QObject::QObject;
    bool ready() const { return !target.isNull(); }
    bool bind(QWindow *window) {
        if (bound || !window || window->isVisible() ||
            QThread::currentThread()!=thread() || window->thread()!=thread()) return false;
        target=window;
        bound=true;
        connect(window,&QObject::destroyed,this,[this]{ emit readyChanged(); });
        emit readyChanged();
        return true;
    }
    Q_INVOKABLE bool beginMove() { return permitted() && target->startSystemMove(); }
    Q_INVOKABLE bool beginResize(int edges) {
        switch(edges) {
        case Qt::LeftEdge: case Qt::RightEdge: case Qt::TopEdge: case Qt::BottomEdge:
        case int(Qt::LeftEdge)|int(Qt::TopEdge): case int(Qt::RightEdge)|int(Qt::TopEdge):
        case int(Qt::LeftEdge)|int(Qt::BottomEdge): case int(Qt::RightEdge)|int(Qt::BottomEdge):
            return permitted() && target->startSystemResize(Qt::Edges::fromInt(edges));
        default: return false;
        }
    }
signals:
    void readyChanged();
private:
    bool permitted() const {
        return QThread::currentThread()==thread() && target && target->isVisible() &&
            target->visibility()==QWindow::Windowed &&
            target->flags().testFlag(Qt::FramelessWindowHint);
    }
    QPointer<QWindow> target;
    bool bound=false;
};
}
