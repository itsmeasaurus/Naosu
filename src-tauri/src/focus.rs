use std::thread;
use std::time::{Duration, Instant};

pub use platform::FrontApp;

const FOCUS_TIMEOUT: Duration = Duration::from_millis(1000);
const POLL_INTERVAL: Duration = Duration::from_millis(10);
// The app reports itself as in front a moment before its text field has keyboard focus
// again, and keys sent in that moment are lost.
const FOCUS_SETTLE: Duration = Duration::from_millis(50);

impl FrontApp {
    pub fn bring_back(&self) -> Result<(), String> {
        if !self.activate() {
            return Err("the app that held the selection could not be brought back".to_string());
        }
        let deadline = Instant::now() + FOCUS_TIMEOUT;
        while !self.is_front() {
            if Instant::now() >= deadline {
                return Err(
                    "the app that held the selection did not come back to the front".into(),
                );
            }
            thread::sleep(POLL_INTERVAL);
        }
        thread::sleep(FOCUS_SETTLE);
        Ok(())
    }
}

#[cfg(target_os = "macos")]
mod platform {
    use objc2::rc::Retained;
    use objc2_app_kit::{NSApplicationActivationOptions, NSRunningApplication, NSWorkspace};

    pub struct FrontApp(Retained<NSRunningApplication>);

    impl FrontApp {
        pub fn current() -> Option<FrontApp> {
            NSWorkspace::sharedWorkspace()
                .frontmostApplication()
                .map(FrontApp)
        }

        pub fn activate(&self) -> bool {
            self.0
                .activateWithOptions(NSApplicationActivationOptions::empty())
        }

        pub(super) fn is_front(&self) -> bool {
            self.0.isActive()
        }
    }
}

#[cfg(target_os = "windows")]
mod platform {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, SetForegroundWindow};

    // The window handle is kept as a number because the raw pointer type cannot be shared
    // between threads, and Windows only ever treats it as an identifier.
    pub struct FrontApp(isize);

    impl FrontApp {
        pub fn current() -> Option<FrontApp> {
            let window = unsafe { GetForegroundWindow() };
            (!window.is_invalid()).then_some(FrontApp(window.0 as isize))
        }

        pub fn activate(&self) -> bool {
            unsafe { SetForegroundWindow(self.window()) }.as_bool()
        }

        pub(super) fn is_front(&self) -> bool {
            (unsafe { GetForegroundWindow() }) == self.window()
        }

        fn window(&self) -> HWND {
            HWND(self.0 as *mut _)
        }
    }
}
