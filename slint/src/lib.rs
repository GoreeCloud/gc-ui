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
