//! Source-level validation helper and test consumer of the shared Slint component.

/// Pure host-side validation for exact current localized availability copy.
/// Rejects blank and Unicode whitespace-only strings without normalizing
/// meaningful text, changing locale or performing any external operation.
pub fn validate_availability_copy(feature: &str, status: &str, explanation: &str) -> bool {
    [feature, status, explanation]
        .into_iter()
        .all(|value| !value.trim().is_empty())
}
#[cfg(test)]
mod tests {
    use i_slint_backend_testing::ElementHandle;
    use slint::platform::{Key, PointerEventButton, WindowEvent};

    slint::slint! {
        #[edition = "1.19"]
        import { GoreeUnavailableAction } from "../ui/GoreeUnavailableAction.slint";
        export component Fixture inherits Window {
            width: 320px;
            height: 480px;
            in property <string> state: "in-development";
            in property <string> label: "Backup automation";
            in property <string> status: "In Development";
            in property <string> explanation: "Backup automation is in development.";
            pure callback validate-copy(string, string, string) -> bool;
            out property <bool> valid: subject.valid;
            out property <bool> feedback-visible: subject.feedback-visible;
            subject := GoreeUnavailableAction {
                availability-state: root.state;
                feature-label: root.label;
                status-label: root.status;
                explanation: root.explanation;
                validate-copy(feature, status, explanation) => { return root.validate-copy(feature, status, explanation); }
            }
        }
    }

    #[test]
    fn native_availability_contract() {
        i_slint_backend_testing::init_no_event_loop();
        let ui = Fixture::new().unwrap();
        assert!(!ui.get_valid(), "missing host validator fails closed");
        ui.on_validate_copy(|feature, status, explanation| {
            super::validate_availability_copy(
                feature.as_str(),
                status.as_str(),
                explanation.as_str(),
            )
        });
        // Establish the binding with a fresh value before displaying.
        ui.set_label("Backup automation ".into());
        ui.set_label("Backup automation".into());
        ui.show().unwrap();
        ui.window()
            .dispatch_event(WindowEvent::WindowActiveChanged(true));
        let button =
            ElementHandle::find_by_accessible_label(&ui, "Backup automation · In Development")
                .next()
                .expect("accessible button");
        assert!(ui.get_valid());
        assert!(!ui.get_feedback_visible());
        assert!(button.size().height >= 44.0);
        assert!(button.size().width >= 44.0);
        assert!(
            button.size().height < 96.0,
            "ordinary status button must not stretch to fill the window"
        );
        button.mock_single_click(PointerEventButton::Left);
        assert!(ui.get_feedback_visible());
        button.mock_single_click(PointerEventButton::Left);
        assert!(ui.get_feedback_visible());
        ui.set_state("unavailable".into());
        ui.set_status("Unavailable".into());
        assert!(!ui.get_feedback_visible());
        let button =
            ElementHandle::find_by_accessible_label(&ui, "Backup automation · Unavailable")
                .next()
                .unwrap();
        button.invoke_accessible_default_action();
        assert!(ui.get_feedback_visible());
        let feedback =
            ElementHandle::find_by_accessible_label(&ui, "Backup automation is in development.")
                .next()
                .expect("feedback accessible text");
        assert_eq!(
            feedback.accessible_live_region(),
            Some(i_slint_backend_testing::AccessibleLiveness::Polite)
        );
        ui.set_explanation("Temporarily unavailable.".into());
        assert!(!ui.get_feedback_visible());
        button.mock_single_click(PointerEventButton::Left);
        assert!(ui.get_feedback_visible());
        ui.set_explanation("Try again later.".into());
        assert!(!ui.get_feedback_visible());
        ui.window().dispatch_event(WindowEvent::KeyPressed {
            text: Key::Tab.into(),
        });
        ui.window().dispatch_event(WindowEvent::KeyReleased {
            text: Key::Tab.into(),
        });
        ui.window().dispatch_event(WindowEvent::KeyPressed {
            text: Key::Space.into(),
        });
        ui.window().dispatch_event(WindowEvent::KeyReleased {
            text: Key::Space.into(),
        });
        assert!(
            ui.get_feedback_visible(),
            "keyboard activation after native pointer focus"
        );
        ui.set_label("النسخ الاحتياطي".into());
        ui.set_status("قيد التطوير".into());
        ui.set_explanation("النسخ الاحتياطي قيد التطوير.".into());
        ui.set_state("in-development".into());
        assert!(ui.get_valid());
        assert!(!ui.get_feedback_visible());
        let localized_button =
            ElementHandle::find_by_accessible_label(&ui, "النسخ الاحتياطي · قيد التطوير")
                .next()
                .expect("localized accessible button");
        assert!(localized_button.size().width >= 44.0);
        assert!(localized_button.size().height >= 44.0);
        localized_button.invoke_accessible_default_action();
        assert!(ui.get_feedback_visible());
        assert!(
            ElementHandle::find_by_accessible_label(&ui, "النسخ الاحتياطي قيد التطوير.",)
                .next()
                .is_some()
        );
        ui.set_state("implemented".into());
        assert!(!ui.get_valid());
        assert!(!ui.get_feedback_visible());
        ui.set_state("planned".into());
        ui.set_explanation("".into());
        assert!(!ui.get_valid());
        ui.set_explanation("Not available yet.".into());
        assert!(ui.get_valid());
        for blank in [" ", "\t\n", "\u{00a0}", "\u{2003}"] {
            ui.set_label(blank.into());
            assert!(!ui.get_valid());
            assert!(!ui.get_feedback_visible());
            ui.set_label("Backup automation".into());
            ui.set_status(blank.into());
            assert!(!ui.get_valid());
            ui.set_status("Coming Soon".into());
            ui.set_explanation(blank.into());
            assert!(!ui.get_valid());
            ui.set_explanation("Not available yet.".into());
            assert!(ui.get_valid());
        }
    }

    #[test]
    fn rendered_availability_stays_content_sized() {
        slint::platform::set_platform(Box::new(i_slint_backend_testing::TestingBackend::new(
            i_slint_backend_testing::TestingBackendOptions {
                mock_time: true,
                threading: false,
                renderer_name: Some("software".into()),
            },
        )))
        .unwrap();
        let ui = Fixture::new().unwrap();
        ui.on_validate_copy(|feature, status, explanation| {
            super::validate_availability_copy(
                feature.as_str(),
                status.as_str(),
                explanation.as_str(),
            )
        });
        for (label, status, explanation) in [
            (
                "Backup automation",
                "In Development",
                "Backup automation is in development.",
            ),
            (
                "النسخ الاحتياطي",
                "قيد التطوير",
                "النسخ الاحتياطي قيد التطوير.",
            ),
        ] {
            ui.set_label(label.into());
            ui.set_status(status.into());
            ui.set_explanation(explanation.into());
            ui.show().unwrap();
            ui.window()
                .dispatch_event(WindowEvent::WindowActiveChanged(true));
            let button =
                ElementHandle::find_by_accessible_label(&ui, &format!("{label} · {status}"))
                    .next()
                    .unwrap();
            assert!(button.size().height >= 44.0 && button.size().height < 96.0);
            assert!(button.size().width >= 44.0);
            button.mock_single_click(PointerEventButton::Left);
            assert!(ui.get_feedback_visible());
            let snapshot = ui.window().take_snapshot().unwrap();
            assert_eq!((snapshot.width(), snapshot.height()), (320, 480));
            let pixels = snapshot.as_slice();
            assert!(
                pixels.iter().any(|pixel| *pixel != pixels[0]),
                "render must not be blank"
            );
        }
    }

    #[test]
    fn copy_validation_rejects_each_blank_field_and_preserves_localized_content() {
        use super::validate_availability_copy as valid;
        for blank in ["", " ", "\t\n", "\u{00a0}", "\u{2003}", "\u{3000}"] {
            assert!(!valid(blank, "Status", "Explanation"));
            assert!(!valid("Feature", blank, "Explanation"));
            assert!(!valid("Feature", "Status", blank));
        }
        assert!(valid(" نسخ احتياطي ", "قريبًا", "日本語の説明"));
        assert!(valid("Sync", "Coming Soon", "Not available yet."));
    }
}

#[cfg(test)]
mod feedback_tests {
    use i_slint_backend_testing::ElementHandle;
    use slint::platform::{Key, PointerEventButton, WindowEvent};
    use std::cell::Cell;
    use std::rc::Rc;

    slint::slint! {
        #[edition = "1.19"]
        import { GoreeTaskFeedback, GoreeTaskState } from "../ui/GoreeTaskFeedback.slint";
        import { Palette } from "std-widgets.slint";
        export { GoreeTaskState }
        export component TaskFixture inherits Window {
            width: 320px;
            height: 400px;
            callback set-dark(bool);
            set-dark(dark) => { Palette.color-scheme = dark ? ColorScheme.dark : ColorScheme.light; }
            in property <length> review-font-size: 16px;
            default-font-size: review-font-size;
            in property <GoreeTaskState> task: { phase: "working", measured: true, done: 1, total: 3, confirmed: false };
            in property <string> label: "Document review";
            in property <string> status: "Review in progress";
            in property <string> action: "Retry";
            in property <bool> recovery-enabled;
            in property <bool> rtl;
            in property <bool> high-contrast;
            pure callback validate-copy(string, string, string) -> bool;
            callback recovery-requested();
            out property <bool> valid: subject.valid;
            out property <bool> show-progress: subject.show-progress;
            out property <float> fraction: subject.fraction;
            subject := GoreeTaskFeedback {
                x: 16px;
                y: 16px;
                width: parent.width - 32px;
                height: parent.height - 32px;
                task: root.task;
                task-label: root.label;
                status-label: root.status;
                action-label: root.action;
                recovery-enabled: root.recovery-enabled;
                rtl: root.rtl;
                high-contrast: root.high-contrast;
                validate-copy(a,b,c) => { return root.validate-copy(a,b,c); }
                recovery-requested => { root.recovery-requested(); }
            }
        }
    }

    fn task(phase: &str, measured: bool, done: i32, total: i32, confirmed: bool) -> GoreeTaskState {
        GoreeTaskState {
            phase: phase.into(),
            measured,
            done,
            total,
            confirmed,
        }
    }

    #[test]
    fn task_feedback_validation_and_runtime() {
        slint::platform::set_platform(Box::new(i_slint_backend_testing::TestingBackend::new(
            i_slint_backend_testing::TestingBackendOptions {
                mock_time: true,
                threading: false,
                renderer_name: Some("software".into()),
            },
        )))
        .unwrap();
        let ui = TaskFixture::new().unwrap();
        assert!(!ui.get_valid(), "missing validator must fail closed");
        ui.on_validate_copy(|a, b, c| {
            super::validate_availability_copy(a.as_str(), b.as_str(), c.as_str())
        });
        ui.set_task(task("working", true, 1, 3, false));
        ui.set_label("Document review ".into());
        ui.set_label("Document review".into());
        assert!(ui.get_valid());
        assert!((ui.get_fraction() - 1.0 / 3.0).abs() < 0.00001);
        for invalid in [
            task("working", true, -1, 3, false),
            task("working", true, 4, 3, false),
            task("working", true, 0, 0, false),
            task("working", false, 1, 0, false),
            task("complete", true, 3, 3, false),
            task("complete", true, 2, 3, true),
            task("unknown", false, 0, 0, false),
        ] {
            ui.set_task(invalid);
            assert!(!ui.get_valid());
            assert!(!ui.get_show_progress());
        }
        ui.set_task(task("working", true, i32::MAX - 1, i32::MAX, false));
        assert!(ui.get_fraction() < 1.0);
        ui.set_task(task("complete", true, 3, 3, true));
        assert_eq!(ui.get_fraction(), 1.0);
        for phase in ["queued", "working", "paused", "failed", "cancelled"] {
            ui.set_task(task(phase, false, 0, 0, false));
            assert!(ui.get_valid());
            assert!(!ui.get_show_progress());
        }
        ui.set_task(task("complete", false, 0, 0, true));
        assert_eq!(ui.get_fraction(), 1.0);
        ui.set_task(task("failed", true, 1, 3, false));
        ui.set_status("Unable to load the next guide".into());
        ui.set_recovery_enabled(true);
        ui.set_action(" ".into());
        assert!(!ui.get_valid());
        ui.set_action("Retry".into());
        assert!(ui.get_valid());
        let recoveries = Rc::new(Cell::new(0));
        let count = recoveries.clone();
        ui.on_recovery_requested(move || count.set(count.get() + 1));
        ui.show().unwrap();
        ui.window()
            .dispatch_event(WindowEvent::WindowActiveChanged(true));
        let progress = ElementHandle::find_by_accessible_label(&ui, "Document review progress")
            .next()
            .unwrap();
        assert_eq!(progress.accessible_value_minimum(), Some(0.0));
        assert_eq!(progress.accessible_value_maximum(), Some(1.0));
        let button = ElementHandle::find_by_accessible_label(&ui, "Retry")
            .next()
            .unwrap();
        assert!(button.size().height >= 44.0 && button.size().height < 96.0);
        assert!(button.size().width >= 44.0 && button.size().width < 320.0);
        button.mock_single_click(PointerEventButton::Left);
        button.invoke_accessible_default_action();
        assert_eq!(recoveries.get(), 2);
        ui.window().dispatch_event(WindowEvent::KeyPressed {
            text: Key::Tab.into(),
        });
        ui.window().dispatch_event(WindowEvent::KeyReleased {
            text: Key::Tab.into(),
        });
        ui.window().dispatch_event(WindowEvent::KeyPressed {
            text: Key::Space.into(),
        });
        ui.window().dispatch_event(WindowEvent::KeyReleased {
            text: Key::Space.into(),
        });
        assert_eq!(recoveries.get(), 3);
        for (rtl, dark) in [(false, false), (true, false), (false, true), (true, true)] {
            ui.invoke_set_dark(dark);
            ui.set_review_font_size(16.0);
            ui.set_label("Document review".into());
            ui.set_status("Unable to load the next guide".into());
            ui.set_action("Retry".into());
            ui.set_rtl(rtl);
            ui.set_high_contrast(rtl);
            if rtl {
                ui.set_review_font_size(22.0);
                ui.set_label("مراجعة المستندات".into());
                ui.set_status("تعذر تحميل الدليل التالي".into());
                ui.set_action("إعادة المحاولة".into());
            }
            // Resolve bindings, then advance the mock clock past native style transitions.
            let _ = ui.window().take_snapshot().unwrap();
            i_slint_backend_testing::testing_backend::mock_elapsed_time(500);
            let snapshot = ui.window().take_snapshot().unwrap();
            assert_eq!((snapshot.width(), snapshot.height()), (320, 400));
            assert!(
                snapshot
                    .as_slice()
                    .iter()
                    .any(|p| *p != snapshot.as_slice()[0])
            );
            if let Ok(directory) = std::env::var("GC_SLINT_TASK_SCREENSHOT_DIR") {
                use std::io::Write;
                let path = std::path::Path::new(&directory).join(format!(
                    "{}-{}.ppm",
                    if dark { "dark" } else { "light" },
                    if rtl { "rtl" } else { "ltr" }
                ));
                let mut file = std::fs::File::create(path).unwrap();
                write!(
                    file,
                    "P6\n{} {}\n255\n",
                    snapshot.width(),
                    snapshot.height()
                )
                .unwrap();
                for pixel in snapshot.as_slice() {
                    file.write_all(&[pixel.r, pixel.g, pixel.b]).unwrap();
                }
            }
        }
    }
}
