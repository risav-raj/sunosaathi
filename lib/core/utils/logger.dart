import 'package:flutter/foundation.dart';

class Logger {
  static const String _tag = 'SUNO_SAATHI';

  static void debug(String message, [Object? data]) {
    if (kDebugMode) {
      _log('DEBUG', message, data);
    }
  }

  static void info(String message, [Object? data]) {
    _log('INFO', message, data);
  }

  static void warning(String message, [Object? data]) {
    _log('WARN', message, data);
  }

  static void error(String message, [Object? error, StackTrace? stackTrace]) {
    _log('ERROR', message, error);
    if (stackTrace != null) {
      _printStackTrace(stackTrace);
    }
  }

  static void wtf(String message, [Object? error, StackTrace? stackTrace]) {
    _log('WTF', message, error);
    if (stackTrace != null) {
      _printStackTrace(stackTrace);
    }
  }

  static void _log(String level, String message, [Object? data]) {
    final timestamp = DateTime.now().toIso8601String().substring(11, 23);
    final buffer = StringBuffer();
    buffer.write('[$timestamp] ');
    buffer.write('[$_tag] ');
    buffer.write('[$level] ');
    buffer.write(message);
    if (data != null) {
      buffer.write(' | $data');
    }
    debugPrint(buffer.toString());
  }

  static void _printStackTrace(StackTrace stackTrace) {
    final lines = stackTrace.toString().split('\n');
    for (final line in lines.take(10)) {
      debugPrint('  $line');
    }
  }

  // Convenience methods for specific features
  static void voice(String message, [Object? data]) => _log('VOICE', message, data);
  static void ai(String message, [Object? data]) => _log('AI', message, data);
  static void firebase(String message, [Object? data]) => _log('FIREBASE', message, data);
  static void navigation(String message, [Object? data]) => _log('NAV', message, data);
  static void ui(String message, [Object? data]) => _log('UI', message, data);
  static void network(String message, [Object? data]) => _log('NET', message, data);
  static void storage(String message, [Object? data]) => _log('STORAGE', message, data);
  static void auth(String message, [Object? data]) => _log('AUTH', message, data);
}