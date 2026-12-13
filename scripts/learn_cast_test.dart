// Paints the Learn pages' cast, each person in one pose with one face, for
// `scripts/learn-art.py`. A flutter test only because that is how Flutter
// paints off screen; it runs inside ../ink_brush_chinese, which has the cast.
//
//   (cd ../ink_brush_chinese && flutter test ../Anki-xiehanzi/scripts/learn_cast_test.dart --dart-define=OUT=<dir>)
//
// → <dir>/<person>-<mood>.png and <person>-<mood>-blink.png (the same
// figure, eyes shut, for the web blink), 600 × 1200, see-through.
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ink_brush_chinese/course/cast.dart';
import 'package:ink_brush_chinese/theme/theme.dart';
import 'package:ink_cast/ink_cast.dart';

const _out = String.fromEnvironment('OUT');

/// A mood: the pose and the face that go together.
const _moods = {
  'wave': (Pose.wave, Expression.happy),
  'point': (Pose.point, Expression.happy),
  'cheer': (Pose.cheer, Expression.laughing),
  'think': (Pose.think, Expression.thinking),
  'shrug': (Pose.shrug, Expression.worried),
  'read': (Pose.read, Expression.neutral),
};

/// Who is painted in which moods. Keep in step with `CastPose` in src/lib/learn/art.ts.
const _cast = {
  'Teacher Lin': ['wave', 'point', 'cheer'],
  'Anna': ['cheer', 'think', 'read'],
  'Mark': ['cheer', 'shrug'],
  'Chen Jia': ['cheer', 'point', 'think', 'read'],
  'Paul': ['cheer', 'shrug'],
};

String _file(String name) => name.toLowerCase().replaceAll(RegExp('[^a-z0-9]+'), '-');

void main() {
  testWidgets('learn cast', (tester) async {
    for (final MapEntry(key: name, value: moods) in _cast.entries) {
      for (final mood in moods) {
        final (pose, face) = _moods[mood]!;
        for (final shut in [false, true]) {
          final key = GlobalKey();
          tester.view.devicePixelRatio = 1;
          tester.view.physicalSize = const Size(300, 600);
          await tester.pumpWidget(Theme(
            data: AppTheme.light,
            child: RepaintBoundary(
              key: key,
              child: CustomPaint(
                size: const Size(300, 600),
                painter: _Still(courseCast[name]!, CharacterFrame(pose: pose, expression: face, blink: shut ? 1 : 0)),
              ),
            ),
          ));
          await tester.runAsync(() async {
            final boundary = key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
            final image = await boundary.toImage(pixelRatio: 2);
            final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
            File('$_out/${_file(name)}-$mood${shut ? '-blink' : ''}.png')
              ..createSync(recursive: true)
              ..writeAsBytesSync(bytes!.buffer.asUint8List());
          });
        }
      }
    }
  });
}

/// One still frame, framed as `CharacterView` frames a whole figure: scaled
/// to fit, feet on the bottom edge.
class _Still extends CustomPainter {
  _Still(this.spec, this.frame);
  final CharacterSpec spec;
  final CharacterFrame frame;

  @override
  void paint(Canvas canvas, Size size) {
    final crop = framingRect(spec, CharacterFraming.full);
    final scale = math.min(size.width / crop.width, size.height / crop.height);
    final at = Alignment.bottomCenter.inscribe(crop.size * scale, Offset.zero & size);
    canvas
      ..translate(at.left, at.top)
      ..scale(scale)
      ..translate(-crop.left, -crop.top);
    paintCharacter(canvas, spec, frame);
  }

  @override
  bool shouldRepaint(_Still old) => false;
}
