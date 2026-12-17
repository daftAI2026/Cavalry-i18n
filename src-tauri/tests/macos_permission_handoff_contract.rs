/**
 * [INPUT]: 依赖 commands/contract/update、native_runtime协调器与AppKit handoff生产源码。
 * [OUTPUT]: 验证 App Management handoff 保持九命令内固定权限边界、CSS viewport 的 forward/return 坐标合同、per-session Channel、drop 后同进程 oracle、业务成功/错误 cleanup、native协调器映射、待协调或nativeRestoreOnly时不进入restart、仅显式 Back 重新捕获持久 Activity 动作并 reverse、透明底整条实时 App row 快照且只在 System Settings 整窗内接受的 file-URL Copy drag、参考同形 532×112 helper 的单行指令 / Back + App row 几何、Settings 右下内嵌定位与多屏四边投影属性、live endpoint 更新、single motion surface 的内容与 shadow/stroke 共用边界、带 overscan 的箭头 spring、Reduce Motion 与无 TCC/AX 自动化副作用；权限链不主动重启 Switcher，系统“退出并重新打开”只产生待实机确认的新会话语义，程序 self-restart 只允许 updater 安装完成后持有。
 * [POS]: src-tauri/tests 的只读 macOS 权限交接守门；证明源码边界与可编译合同，不冒充首次授权、多屏或真实 System Settings drop 证据。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
use std::{fs, path::Path};

fn read(relative: &str) -> String {
    fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join(relative)).unwrap()
}

fn numeric_constant(source: &str, name: &str) -> f64 {
    let marker = format!("{name} = ");
    let tail = source
        .split_once(&marker)
        .unwrap_or_else(|| panic!("missing constant {name}"))
        .1;
    tail.split_once(';')
        .unwrap_or_else(|| panic!("unterminated constant {name}"))
        .0
        .trim()
        .parse()
        .unwrap_or_else(|_| panic!("constant {name} must remain numeric"))
}

#[test]
fn handoff_stays_inside_the_fixed_command_and_real_apply_oracle() {
    let commands = read("src/commands.rs");
    let contract = read("src/commands/contract.rs");
    let rust_owner = read("src/macos_permission_handoff.rs");
    let update = read("src/commands/update.rs");

    assert!(commands.contains("pub fn open_privacy_security("));
    assert!(commands.contains("request: PermissionHandoffRequest"));
    assert!(commands.contains("on_event: tauri::ipc::Channel<PermissionHandoffEvent>"));
    assert!(commands.contains("finalize_permission_handoff(result)"));
    assert!(!commands.contains("!payload.permission_required"));
    assert!(!commands.contains("start_permission_handoff"));
    assert!(contract.contains("self.permission == \"appManagement\""));
    assert!(contract.contains("return_rect"));
    assert!(contract.contains("viewport_css"));
    assert!(contract.contains("match (self.source_rect, self.return_rect, self.viewport_css)"));
    assert!(contract.contains("(None, None, None) => true"));
    assert!(!commands.contains("finish_app_management_handoff(true)"));
    assert!(rust_owner.contains("PermissionHandoffEvent"));
    assert!(
        !commands.contains("app.restart()"),
        "permission commands must not duplicate macOS-managed Quit & Reopen"
    );
    assert_eq!(
        update.matches("app.restart()").count(),
        1,
        "programmatic Switcher self-restart belongs only to the completed updater install path"
    );
}

#[test]
fn protected_commit_cleans_handoff_before_restart_and_finalizer_cleans_every_failure() {
    let commands = read("src/commands.rs");

    let finalizer_start = commands
        .find("fn finalize_permission_handoff(payload: ActionPayload)")
        .expect("permission finalizer missing");
    let finalizer_end = commands
        .find("fn complete_permission_handoff_after_commit()")
        .expect("protected-commit handoff helper missing");
    let finalizer = &commands[finalizer_start..finalizer_end];
    assert!(finalizer.contains("if !payload.ok"));
    assert!(!finalizer.contains("payload.permission_required"));
    assert!(!finalizer.contains("finish_app_management_handoff(true)"));

    let apply_start = commands
        .find("let applied = match applied_result")
        .expect("protected apply call missing");
    let apply_gate = commands[apply_start..]
        .find("if !should_restart_after_apply(&applied, native_runtime_enabled)")
        .map(|offset| apply_start + offset)
        .expect("protected apply result gate missing");
    let cleanup_start = commands
        .find("complete_permission_handoff_after_commit();")
        .expect("commit cleanup trigger missing");
    let restart_start = commands
        .find("let mut restart_phase = contract::OperationPhaseGuard::start")
        .expect("restart phase missing");

    assert!(commands.contains("apply::apply_language_inner_with_reporter("));
    assert!(commands.contains("native_runtime::apply("));
    assert!(commands.contains("&_guard,"));
    let native_runtime = read("src/commands/native_runtime.rs");
    assert!(native_runtime.contains("let language = native_action_language(language);"));
    assert!(native_runtime.contains("super::context::RESTORE_OFFICIAL_ACTION"));
    let restart_policy_start = commands
        .find("fn should_restart_after_apply(")
        .expect("restart policy missing");
    let restart_policy = &commands[restart_policy_start..apply_start];
    assert!(restart_policy.contains("!applied.native_restore_only"));
    assert!(restart_policy.contains("native_runtime && applied.reconciliation_required"));
    assert!(apply_start < apply_gate);
    assert!(
        apply_gate < cleanup_start,
        "cleanup must follow the protected apply result"
    );
    assert!(
        cleanup_start < restart_start,
        "cleanup must begin before restart"
    );
    assert!(commands[apply_gate..cleanup_start].contains("return Ok(applied);"));
    assert_eq!(
        commands
            .matches("finish_app_management_handoff(true)")
            .count(),
        0,
        "business completion must not reverse into a resolved permission action"
    );
}

#[test]
fn native_owner_uses_public_dragging_and_never_edits_permission_state() {
    let native = read("native/macos_permission_handoff.m");

    for required in [
        "NSWindowStyleMaskNonactivatingPanel",
        "NSPasteboardTypeFileURL",
        "NSDragOperationCopy",
        "beginDraggingSessionWithItems",
        "accessibilityDisplayShouldReduceMotion",
        "accessibilityDisplayShouldReduceTransparency",
        "CGWindowListCopyWindowInfo",
        "CAVOutcomeRetryRequested",
        "CASpringAnimation",
        "CAVArrowMass",
        "CAVArrowStiffness",
        "CAVArrowDamping",
        "NSRect screenFrame = CAVIntegralRectForScale(screen.frame, scale)",
        "initWithScreen:screen frame:screenFrame",
        "[panel addChildWindow:arrowPanel ordered:NSWindowAbove]",
        "arrowPanel.ignoresMouseEvents = NO",
        "NSTrackingMouseEnteredAndExited",
        "arrow.onHover = ^{ [weakSelf stretchArrow:nil]; }",
        "NSPasteboardItemDataProvider",
        "[pasteboardItem setDataProvider:self forTypes:@[NSPasteboardTypeFileURL]]",
        "provideDataForType:(NSPasteboardType)type",
        "NSImage *dragImage = CAVSnapshot(self.appRowView, self.appRowView.bounds)",
        "[item setDraggingFrame:dragFrame contents:dragImage]",
        "draggingSession:(NSDraggingSession *)session willBeginAtPoint:(NSPoint)screenPoint",
        "self.appRowView.hidden = YES",
        "self.appRowView.hidden = NO",
        "NSBox *box",
        "NSView *appRowView",
        "CAVFlippedView",
        "[_appRowView addSubview:_iconView]",
        "[_appRowView addSubview:_titleField]",
        "Drag %@ to the list above to allow App Management",
        "NSBezelStyleCircular",
        "@available(macOS 11.0, *)",
        "NSImageNameGoLeftTemplate",
        "CAVTextBack",
    ] {
        assert!(
            native.contains(required),
            "missing native boundary: {required}"
        );
    }
    for rejected_target_mismatch in [
        "CAVDragImageSize",
        "icon.size = NSMakeSize",
        "CAVDragThreshold",
        "mouseDragged:(NSEvent *)event",
        "CAVTransitionCorridor",
        "sliceFrame",
        "[surface addSubview:arrow]",
    ] {
        assert!(
            !native.contains(rejected_target_mismatch),
            "target sample contract forbids this drag/overlay mismatch: {rejected_target_mismatch}"
        );
    }
    for forbidden in [
        "TCC.db",
        "AXUIElement",
        "CGEventPost",
        "sqlite3",
        "kTCCService",
        "ScreenCaptureKit",
    ] {
        assert!(
            !native.contains(forbidden),
            "forbidden permission automation: {forbidden}"
        );
    }
    assert!(native.contains("[self addSubview:_box]"));
    assert!(native.contains("[self addSubview:_appRowView]"));
    assert!(native.find("[self addSubview:_box]") < native.find("[self addSubview:_appRowView]"));
    assert!(!native.contains("detailField"));
    assert!(!native.contains("buttonWithTitle:CAVHelperText(CAVTextRetry)"));
    assert!(!native.contains("buttonWithTitle:CAVHelperText(CAVTextCancel)"));
    assert!(
        !native.contains("CAVSnapshot(self, dragFrame)"),
        "the drag image must exclude the sibling NSBox background"
    );
}

#[test]
fn native_drop_retry_requires_copy_inside_the_live_settings_window() {
    let native = read("native/macos_permission_handoff.m");

    assert!(native.contains(
        "dragDidEndWithOperation:(NSDragOperation)operation atScreenPoint:(NSPoint)screenPoint"
    ));
    assert!(native.contains("NSRect currentSettingsFrame = CAVSystemSettingsWindowFrame();"));
    assert!(native.contains("BOOL copyAccepted = operation == NSDragOperationCopy;"));
    assert!(native.contains("NSPointInRect(screenPoint, currentSettingsFrame)"));
    assert!(native.contains("if (copyAccepted && endedInsideSettings)"));
    assert!(!native.contains("if ((operation & NSDragOperationCopy) != CAVZero)"));
}

#[test]
fn native_helper_matches_the_reference_instruction_back_and_app_row_geometry() {
    let native = read("native/macos_permission_handoff.m");
    let helper_width = numeric_constant(&native, "CAVHelperWidth");
    let helper_height = numeric_constant(&native, "CAVHelperHeight");
    let arrow_size = numeric_constant(&native, "CAVArrowSize");
    let instruction_top = numeric_constant(&native, "CAVInstructionTop");
    let instruction_height = numeric_constant(&native, "CAVInstructionHeight");
    let row_top = numeric_constant(&native, "CAVRowTop");
    let row_height = numeric_constant(&native, "CAVRowHeight");
    let horizontal_inset = numeric_constant(&native, "CAVHelperHorizontalInset");
    let back_size = numeric_constant(&native, "CAVBackButtonSize");
    let back_gap = numeric_constant(&native, "CAVBackToRowGap");
    let arrow_mass = numeric_constant(&native, "CAVArrowMass");
    let arrow_stiffness = numeric_constant(&native, "CAVArrowStiffness");
    let arrow_damping = numeric_constant(&native, "CAVArrowDamping");

    assert_eq!((helper_width, helper_height), (532.0, 112.0));
    assert_eq!((instruction_top, instruction_height), (12.0, 28.0));
    assert_eq!((row_top, row_height), (52.0, 44.0));
    assert_eq!((horizontal_inset, back_size, back_gap), (16.0, 32.0, 16.0));
    assert_eq!(arrow_size, 28.0);
    assert_eq!(
        (arrow_mass, arrow_stiffness, arrow_damping),
        (1.0, 200.0, 11.0)
    );
    assert_eq!(instruction_top + instruction_height + 12.0, row_top);
    assert_eq!(row_top + row_height + horizontal_inset, helper_height);
    assert!(native.contains("instructionGroupX + CAVArrowSize + CAVArrowTextGap"));
    assert!(native.contains("CAVHelperHorizontalInset + CAVBackButtonSize + CAVBackToRowGap"));
    assert!(native.contains("BOOL canReverse = [self refreshReturnCapture];"));
    assert!(native.contains("[self finishWithReverse:canReverse];"));
    assert!(native.contains("CAVSourceScreenRect(self.sourceView, self.returnRectCSS"));
    assert!(native.contains("self.sourceImage = image;"));
}

#[test]
fn native_helper_matches_settings_lower_right_geometry_and_refreshes_the_live_flight_endpoint() {
    let native = read("native/macos_permission_handoff.m");
    let helper_start = native
        .find("static NSRect CAVHelperFrame(NSRect settingsFrame)")
        .expect("helper placement function missing");
    let helper_end = native[helper_start..]
        .find("static NSString *CAVScreenTopologyKey")
        .map(|offset| helper_start + offset)
        .expect("helper placement boundary missing");
    let helper = &native[helper_start..helper_end];
    let helper_width = numeric_constant(&native, "CAVHelperWidth");
    let helper_height = numeric_constant(&native, "CAVHelperHeight");
    let screen_inset = numeric_constant(&native, "CAVScreenInset");
    let half_inset = screen_inset * numeric_constant(&native, "CAVHalf");

    assert!(helper.contains(
        "CGFloat x = NSMaxX(settingsFrame) - CAVHelperWidth - CAVScreenInset * CAVHalf;"
    ));
    assert!(helper.contains("CGFloat y = NSMinY(settingsFrame) + CAVScreenInset * CAVHalf;"));
    assert!(helper.contains("x = MAX(NSMinX(visible) + CAVScreenInset,"));
    assert!(helper.contains("MIN(x, NSMaxX(visible) - CAVHelperWidth - CAVScreenInset)"));
    assert!(helper.contains("y = MAX(NSMinY(visible) + CAVScreenInset,"));
    assert!(helper.contains("MIN(y, NSMaxY(visible) - CAVHelperHeight - CAVScreenInset)"));

    let helper_origin = |settings_min_x: f64,
                         settings_min_y: f64,
                         settings_width: f64,
                         visible_min_x: f64,
                         visible_min_y: f64,
                         visible_max_x: f64,
                         visible_max_y: f64| {
        let x = (settings_min_x + settings_width - helper_width - half_inset).clamp(
            visible_min_x + screen_inset,
            visible_max_x - helper_width - screen_inset,
        );
        let y = (settings_min_y + half_inset).clamp(
            visible_min_y + screen_inset,
            visible_max_y - helper_height - screen_inset,
        );
        (x, y)
    };
    let settings_helper = helper_origin(153.0, 139.0, 740.0, 0.0, 0.0, 1710.0, 1073.0);
    assert_eq!(settings_helper, (351.0, 149.0));
    assert_eq!(settings_helper.0 + helper_width, 153.0 + 740.0 - half_inset);
    assert_eq!(settings_helper.1, 139.0 + half_inset);
    // Cross all four edges, including a panel that only just fits and secondary displays.
    let probes = |lo: f64, hi: f64| {
        [
            lo - 500.,
            lo - 0.5,
            lo,
            (lo + hi) / 2.,
            hi,
            hi + 0.5,
            hi + 500.,
        ]
    };
    for (left, bottom, width, height) in [
        (0., 0., 1710., 1073.),
        (-1920., -240., 1920., 1080.),
        (1350., -1080., 900., 1440.),
        (-572., 400., 572., 152.),
    ] {
        let right = left + width;
        let top = bottom + height;
        let x_bounds = (left + screen_inset, right - helper_width - screen_inset);
        let y_bounds = (bottom + screen_inset, top - helper_height - screen_inset);
        for x in probes(x_bounds.0, x_bounds.1) {
            for y in probes(y_bounds.0, y_bounds.1) {
                let settings_x = x + helper_width + half_inset - 740.;
                let settings_y = y - half_inset;
                let (px, py) =
                    helper_origin(settings_x, settings_y, 740., left, bottom, right, top);
                for (want, got, (lo, hi)) in [(x, px, x_bounds), (y, py, y_bounds)] {
                    assert!((lo..=hi).contains(&got));
                    // No other legal position can be any closer to the requested origin.
                    assert!((want - got) * (lo - got) <= 0.);
                    assert!((want - got) * (hi - got) <= 0.);
                }
            }
        }
    }

    let tracking_start = native
        .find("- (void)trackSettings:(NSTimer *)timer")
        .expect("Settings tracking function missing");
    let tracking_end = native[tracking_start..]
        .find("- (void)buildHelperAtFrame:")
        .map(|offset| tracking_start + offset)
        .expect("Settings tracking boundary missing");
    assert!(native[tracking_start..tracking_end]
        .contains("[self moveHelperToFrame:CAVHelperFrame(settingsFrame)]"));

    let move_start = native
        .find("- (void)moveHelperToFrame:(NSRect)frame")
        .expect("helper move function missing");
    let move_end = native[move_start..]
        .find("- (void)updateTargetGeometry")
        .map(|offset| move_start + offset)
        .expect("helper target refresh boundary missing");
    let movement = &native[move_start..move_end];
    assert!(movement.contains("setFrame:frame"));
    assert!(movement.contains("[self updateTargetGeometry];"));

    let target_start = native
        .find("- (void)updateTargetGeometry")
        .expect("target geometry function missing");
    let target_end = native[target_start..]
        .find("- (void)back:")
        .map(|offset| target_start + offset)
        .expect("target geometry boundary missing");
    assert!(native[target_start..target_end]
        .contains("self.targetScreenRect = [self.helperPanel convertRectToScreen:rowRect]"));

    let center_start = native
        .find("- (NSPoint)centerAtProgress:(CGFloat)progress")
        .expect("flight center function missing");
    let center_end = native[center_start..]
        .find("- (NSRect)motionFrameForProgress:")
        .map(|offset| center_start + offset)
        .expect("flight frame boundary missing");
    let center = &native[center_start..center_end];
    assert!(center.contains("NSMidX(self.targetScreenRect)"));
    assert!(center.contains("NSMidY(self.targetScreenRect)"));
}

#[test]
fn native_motion_surface_keeps_content_and_effect_layers_on_one_geometry_owner() {
    let native = read("native/macos_permission_handoff.m");

    for required in [
        "@property(nonatomic, strong) NSView *motionSurfaceView;",
        "_motionSurfaceView = [[NSView alloc] initWithFrame:NSZeroRect];",
        "[self addSubview:_motionSurfaceView];",
        "[_motionSurfaceView.layer addSublayer:shadow];",
        "[_motionSurfaceView.layer addSublayer:_strokeLayer];",
        "[_motionSurfaceView addSubview:imageView];",
        "self.motionSurfaceView.frame = frame;",
        "NSRect bounds = self.motionSurfaceView.bounds;",
        "self.sourceImageView.frame = bounds;",
        "self.targetImageView.frame = bounds;",
        "self.strokeLayer.frame = bounds;",
        "shadow.frame = bounds;",
        "CGPathRef path = CAVRoundedPath(bounds);",
    ] {
        assert!(
            native.contains(required),
            "motion surface must own content and visual effects together: {required}"
        );
    }
    assert!(
        !native.contains("[self.layer addSublayer:shadow]"),
        "shadow layers must not remain siblings of the animated surface"
    );
    assert!(
        !native.contains("self.sourceImageView.frame = frame;"),
        "content must be positioned in the animated surface's local bounds"
    );
}

#[test]
fn native_arrow_matches_reference_spring_and_has_unclipped_overscan_canvas() {
    let native = read("native/macos_permission_handoff.m");
    let arrow_size = numeric_constant(&native, "CAVArrowSize");
    let scale_x = numeric_constant(&native, "CAVArrowScaleX");
    let scale_y = numeric_constant(&native, "CAVArrowScaleY");
    let shadow_opacity = numeric_constant(&native, "CAVArrowShadowOpacity");
    let shadow_radius = numeric_constant(&native, "CAVArrowShadowRadius");
    let shadow_y = numeric_constant(&native, "CAVArrowShadowY");
    let mass = numeric_constant(&native, "CAVArrowMass");
    let stiffness = numeric_constant(&native, "CAVArrowStiffness");
    let damping = numeric_constant(&native, "CAVArrowDamping");
    let initial_delay = numeric_constant(&native, "CAVArrowInitialDelay");
    let stretch_duration = numeric_constant(&native, "CAVArrowStretchDuration");
    let idle_duration = numeric_constant(&native, "CAVArrowIdleDuration");

    assert_eq!(arrow_size, 28.0);
    assert_eq!((scale_x, scale_y), (1.15, 1.6));
    assert_eq!((shadow_opacity, shadow_radius, shadow_y), (0.23, 7.0, 4.0));
    assert_eq!((mass, stiffness, damping), (1.0, 200.0, 11.0));
    assert_eq!(
        (initial_delay, stretch_duration, idle_duration),
        (0.5, 0.25, 4.0)
    );

    for required in [
        "static const CGFloat CAVArrowShadowBottomInset = CAVArrowShadowRadius + CAVArrowShadowY;",
        "static const CGFloat CAVArrowCanvasWidth = CAVArrowSize + CAVTwo * CAVArrowShadowRadius;",
        "static const CGFloat CAVArrowCanvasHeight = CAVArrowSize * CAVArrowScaleY + CAVArrowShadowRadius + CAVArrowShadowBottomInset;",
        "CGFloat arrowGlyphScreenX = NSMinX(frame) + arrowX;",
        "CGFloat arrowGlyphScreenY = NSMinY(frame) + arrowY;",
        "CGFloat arrowPanelLeft = arrowGlyphScreenX - CAVArrowShadowRadius;",
        "CGFloat arrowPanelBottom = arrowGlyphScreenY - CAVArrowShadowBottomInset;",
        "CAVArrowCanvasWidth, CAVArrowCanvasHeight",
        "NSRect arrowGlyphFrame = NSMakeRect(CAVArrowShadowRadius,",
        "CAVArrowShadowBottomInset,",
        "arrow.layer.anchorPoint = CGPointMake(CAVHalf, CAVOne); arrow.frame = arrowGlyphFrame;",
        "arrow.layer.geometryFlipped = YES",
        "arrow.layer.masksToBounds = NO",
        "arrow.layer.shadowOpacity = CAVArrowShadowOpacity",
        "arrow.layer.shadowRadius = CAVArrowShadowRadius",
        "arrow.layer.shadowOffset = CGSizeMake(CAVZero, CAVArrowShadowY)",
        "spring.initialVelocity = CAVZero",
        "spring.duration = spring.settlingDuration",
        "[self scheduleArrowCycleAfter:CAVArrowIdleDuration]",
    ] {
        assert!(
            native.contains(required),
            "arrow reference contract or clipping guard missing: {required}"
        );
    }
    assert!(
        native.contains("arrowPanel.contentView = arrowCanvas"),
        "the overscan canvas must be the child panel content view"
    );
    assert!(
        !native.contains("CAVArrowSize, CAVArrowSize);\n  CAVNonActivatingPanel"),
        "the arrow panel must not revert to a tight 28x28 clipping window"
    );
    assert!(
        !native.contains("CAVArrowVerticalOffset"),
        "overscan must not move the locked resting glyph coordinate"
    );
}

#[test]
fn native_owner_falls_back_without_a_source_and_cleans_up_lost_settings() {
    let native = read("native/macos_permission_handoff.m");

    assert!(native.contains(
        "BOOL staticFallback = self.reducedMotion || !self.sourceImage || NSIsEmptyRect(self.sourceScreenRect);"
    ));
    assert!(native.contains("if (staticFallback)"));
    assert!(native.contains("[self.helperPanel orderFront:nil]"));
    assert!(native.contains("self.missingSettingsAttempts < CAVSettingsMissingGrace"));
    assert!(native
        .contains("[self sendOutcome:CAVOutcomeDismissed terminal:YES];\n    [self cleanup];"));
    assert!(
        native.contains("[self sendOutcome:CAVOutcomeError terminal:YES];\n    [self cleanup];")
    );
    assert!(native.contains("- (BOOL)canBecomeKeyWindow { return NO; }"));
    assert!(native.contains("- (BOOL)canBecomeMainWindow { return NO; }"));
}
