//! Test-only consumer of the actual shared Slint source component.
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
            out property <bool> valid: subject.valid;
            out property <bool> feedback-visible: subject.feedback-visible;
            subject := GoreeUnavailableAction {
                availability-state: root.state;
                feature-label: root.label;
                status-label: root.status;
                explanation: root.explanation;
            }
        }
    }

    #[test]
    fn native_availability_contract() {
        i_slint_backend_testing::init_no_event_loop();
        let ui = Fixture::new().unwrap();
        ui.show().unwrap();
        ui.window().dispatch_event(WindowEvent::WindowActiveChanged(true));
        let button = ElementHandle::find_by_accessible_label(&ui, "Backup automation · In Development").next().expect("accessible button");
        assert!(ui.get_valid());
        assert!(!ui.get_feedback_visible());
        assert!(button.size().height >= 44.0);
        button.mock_single_click(PointerEventButton::Left);
        assert!(ui.get_feedback_visible());
        button.mock_single_click(PointerEventButton::Left);
        assert!(ui.get_feedback_visible());
        ui.set_state("unavailable".into());
        ui.set_status("Unavailable".into());
        assert!(!ui.get_feedback_visible());
        let button = ElementHandle::find_by_accessible_label(&ui, "Backup automation · Unavailable").next().unwrap();
        button.invoke_accessible_default_action();
        assert!(ui.get_feedback_visible());
        let feedback = ElementHandle::find_by_accessible_label(&ui, "Backup automation is in development.").next().expect("feedback accessible text");
        assert_eq!(feedback.accessible_live_region(), Some(i_slint_backend_testing::AccessibleLiveness::Polite));
        ui.set_explanation("Temporarily unavailable.".into());
        assert!(!ui.get_feedback_visible());
        button.mock_single_click(PointerEventButton::Left);
        assert!(ui.get_feedback_visible());
        ui.set_explanation("Try again later.".into());
        assert!(!ui.get_feedback_visible());
        ui.window().dispatch_event(WindowEvent::KeyPressed { text: Key::Tab.into() });
        ui.window().dispatch_event(WindowEvent::KeyReleased { text: Key::Tab.into() });
        ui.window().dispatch_event(WindowEvent::KeyPressed { text: Key::Space.into() });
        ui.window().dispatch_event(WindowEvent::KeyReleased { text: Key::Space.into() });
        assert!(ui.get_feedback_visible(), "keyboard activation after native pointer focus");
        ui.set_state("implemented".into());
        assert!(!ui.get_valid());
        assert!(!ui.get_feedback_visible());
        ui.set_state("planned".into());
        ui.set_explanation("".into());
        assert!(!ui.get_valid());
    }
}
