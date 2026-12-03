#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Point {
    pub x: i32,
    pub y: i32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Size {
    pub width: i32,
    pub height: i32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Area {
    pub origin: Point,
    pub size: Size,
}

pub fn popup_position(cursor: Point, popup: Size, area: Area, gap: i32) -> Point {
    let left = area.origin.x;
    let top = area.origin.y;
    let right = left + area.size.width;
    let bottom = top + area.size.height;

    let x = (cursor.x + gap).min(right - popup.width).max(left);
    let below = cursor.y + gap;
    let y = if below + popup.height <= bottom {
        below
    } else {
        (cursor.y - gap - popup.height).max(top)
    };
    Point { x, y }
}

#[cfg(test)]
mod tests {
    use super::*;

    const POPUP: Size = Size {
        width: 400,
        height: 300,
    };
    const SCREEN: Area = Area {
        origin: Point { x: 0, y: 0 },
        size: Size {
            width: 1920,
            height: 1080,
        },
    };

    fn at(x: i32, y: i32) -> Point {
        Point { x, y }
    }

    #[test]
    fn places_the_popup_below_and_right_of_the_cursor() {
        assert_eq!(
            popup_position(at(100, 100), POPUP, SCREEN, 10),
            at(110, 110)
        );
    }

    #[test]
    fn moves_left_to_stay_inside_the_right_edge() {
        assert_eq!(
            popup_position(at(1800, 100), POPUP, SCREEN, 10),
            at(1520, 110)
        );
    }

    #[test]
    fn opens_above_the_cursor_near_the_bottom_edge() {
        assert_eq!(
            popup_position(at(100, 1000), POPUP, SCREEN, 10),
            at(110, 690)
        );
    }

    #[test]
    fn stays_inside_a_screen_that_is_not_at_the_origin() {
        let second_screen = Area {
            origin: at(-1280, 200),
            size: Size {
                width: 1280,
                height: 720,
            },
        };
        assert_eq!(
            popup_position(at(-50, 850), POPUP, second_screen, 10),
            at(-400, 540)
        );
    }

    #[test]
    fn keeps_the_top_left_corner_visible_on_a_screen_smaller_than_the_popup() {
        let tiny = Area {
            origin: at(0, 0),
            size: Size {
                width: 300,
                height: 200,
            },
        };
        assert_eq!(popup_position(at(150, 100), POPUP, tiny, 10), at(0, 0));
    }
}
