import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:speech_to_text/speech_to_text.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:vibration/vibration.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/logger.dart';
import '../../../complaints/presentation/screens/complaint_category_screen.dart';
import '../../providers/voice_assistant_provider.dart';

class VoiceAssistantScreen extends ConsumerStatefulWidget {
  const VoiceAssistantScreen({super.key});

  @override
  ConsumerState<VoiceAssistantScreen> createState() => _VoiceAssistantScreenState();
}

class _VoiceAssistantScreenState extends ConsumerState<VoiceAssistantScreen>
    with TickerProviderStateMixin {
  late SpeechToText _speechToText;
  late FlutterTts _flutterTts;
  late AnimationController _pulseController;
  late AnimationController _waveController;
  late AnimationController _listeningController;

  bool _isListening = false;
  bool _isSpeaking = false;
  String _recognizedText = '';
  String _lastResponse = '';
  List<ConversationMessage> _messages = [];
  String _currentLanguage = 'hi';

  @override
  void initState() {
    super.initState();
    _initializeServices();
    _initializeAnimations();
    _loadLanguage();
    _startWelcomeMessage();
  }

  Future<void> _initializeServices() async {
    _speechToText = SpeechToText();
    _flutterTts = FlutterTts();

    // Configure TTS
    await _flutterTts.setLanguage('hi-IN');
    await _flutterTts.setSpeechRate(0.5);
    await _flutterTts.setVolume(1.0);
    await _flutterTts.setPitch(1.0);

    _flutterTts.setStartHandler(() {
      setState(() => _isSpeaking = true);
    });

    _flutterTts.setCompletionHandler(() {
      setState(() => _isSpeaking = false);
      if (_isListening) {
        _startListening();
      }
    });

    _flutterTts.setErrorHandler((msg) {
      Logger.error('TTS Error: $msg');
      setState(() => _isSpeaking = false);
    });

    // Initialize speech recognition
    final available = await _speechToText.initialize(
      onError: (error) => Logger.error('Speech error: $error'),
      onStatus: (status) => Logger.voice('Speech status: $status'),
    );

    if (!available) {
      Logger.warning('Speech recognition not available');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('आवाज पहचान उपलब्ध नहीं है। टेक्स्ट इनपुट का उपयोग करें।')),
        );
      }
    }
  }

  void _initializeAnimations() {
    _pulseController = AnimationController(
      duration: const Duration(milliseconds: 1500),
      vsync: this,
    )..repeat(reverse: true);

    _waveController = AnimationController(
      duration: const Duration(milliseconds: 1000),
      vsync: this,
    );

    _listeningController = AnimationController(
      duration: const Duration(milliseconds: 500),
      vsync: this,
    );
  }

  Future<void> _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _currentLanguage = prefs.getString(AppConstants.keyPreferredLanguage) ?? 'hi';
    });
  }

  Future<void> _startWelcomeMessage() async {
    final welcomeMessages = {
      'hi': 'नमस्ते! मैं सूनो साथी हूँ। बताइए, आपके एरिया में क्या समस्या है?',
      'en': 'Namaste! I am Suno Saathi. Tell me, what problem is there in your area?',
      'bho': 'नमस्कार! हम सूनो साथी बानी। बतावा, तोहार एरिया में का समस्या बा?',
      'mai': 'प्रणाम! हम सूनो साथी अछि। बतैब, तोहार एरिया में के समस्या अछि?',
      'hinglish': 'Namaste! Main Suno Saathi hoon. Bataiye, aapke area mein kya samasya hai?',
    };

    final message = welcomeMessages[_currentLanguage] ?? welcomeMessages['hi']!;
    await _speak(message);
    _addMessage(ConversationMessage(
      text: message,
      isUser: false,
      timestamp: DateTime.now(),
    ));
  }

  Future<void> _speak(String text) async {
    try {
      await _flutterTts.speak(text);
    } catch (e) {
      Logger.error('TTS speak failed', e);
    }
  }

  void _startListening() async {
    if (!_speechToText.isAvailable) return;

    setState(() {
      _isListening = true;
      _recognizedText = '';
    });

    _listeningController.repeat();
    _waveController.repeat();

    // Vibrate on start
    await Vibration.vibrate(duration: 50);

    final localeId = _getLocaleId(_currentLanguage);

    _speechToText.listen(
      onResult: (result) {
        setState(() {
          _recognizedText = result.recognizedWords;
        });

        if (result.finalResult) {
          _processUserInput(_recognizedText);
        }
      },
      listenFor: AppConstants.voiceTimeout,
      pauseFor: AppConstants.voiceSilenceTimeout,
      partialResults: true,
      localeId: localeId,
      cancelOnError: true,
    );
  }

  void _stopListening() {
    _speechToText.stop();
    setState(() => _isListening = false);
    _listeningController.stop();
    _waveController.stop();
  }

  String _getLocaleId(String languageCode) {
    switch (languageCode) {
      case 'hi':
        return 'hi_IN';
      case 'en':
        return 'en_IN';
      case 'bho':
        return 'hi_IN'; // Bhojpuri uses Hindi locale
      case 'mai':
        return 'hi_IN'; // Maithili uses Hindi locale
      case 'hinglish':
        return 'hi_IN'; // Hinglish uses Hindi locale
      default:
        return 'hi_IN';
    }
  }

  void _processUserInput(String text) {
    if (text.trim().isEmpty) {
      _handleEmptyInput();
      return;
    }

    _addMessage(ConversationMessage(
      text: text,
      isUser: true,
      timestamp: DateTime.now(),
    ));

    _stopListening();

    // Process with AI conversation engine
    ref.read(voiceAssistantProvider.notifier).processInput(
      text,
      _currentLanguage,
      _messages,
    ).then((response) {
      if (mounted) {
        _handleAIResponse(response);
      }
    });
  }

  void _handleEmptyInput() {
    _stopListening();
    final emptyMessages = {
      'hi': 'मुझे कुछ सुनाई नहीं दिया। कृपया फिर से बोलें।',
      'en': 'I didn\'t hear anything. Please speak again.',
      'bho': 'हमके कुछ सुनाई ना देवल। कृपया दुहराईं।',
      'mai': 'हमरा के किछु सुनाई न देत। कृपया दुहरैत।',
      'hinglish': 'Mujhe kuch sunai nahi diya. Please boliye phir se.',
    };
    _speak(emptyMessages[_currentLanguage] ?? emptyMessages['hi']!);
  }

  void _handleAIResponse(AIResponse response) {
    _addMessage(ConversationMessage(
      text: response.text,
      isUser: false,
      timestamp: DateTime.now(),
      action: response.action,
      actionData: response.actionData,
    ));

    _speak(response.text).then((_) {
      if (response.shouldListen && mounted) {
        Future.delayed(const Duration(milliseconds: 500), () {
          if (mounted) _startListening();
        });
      }
    });

    // Handle navigation actions
    if (response.action != null) {
      _handleAction(response.action!, response.actionData);
    }
  }

  void _handleAction(String action, Map<String, dynamic>? data) {
    switch (action) {
      case 'navigate_complaint_category':
        context.push('/complaint-category', extra: data);
        break;
      case 'navigate_location':
        context.push('/location-confirmation', extra: data);
        break;
      case 'navigate_photo':
        context.push('/photo-evidence', extra: data);
        break;
      case 'navigate_review':
        context.push('/complaint-review', extra: data);
        break;
      case 'navigate_confirmation':
        context.push('/submission-confirmation', extra: data);
        break;
      case 'show_complaints':
        context.push('/my-complaints');
        break;
      case 'show_complaint_details':
        if (data?['complaintId'] != null) {
          context.push('/complaint-details/${data['complaintId']}');
        }
        break;
    }
  }

  void _addMessage(ConversationMessage message) {
    setState(() {
      _messages.add(message);
    });
  }

  void _onMicTap() {
    if (_isListening) {
      _stopListening();
    } else if (_isSpeaking) {
      _flutterTts.stop();
    } else {
      _startListening();
    }
  }

  void _onTextInput(String text) {
    if (text.trim().isNotEmpty) {
      _processUserInput(text);
    }
  }

  @override
  void dispose() {
    _pulseController.dispose();
    _waveController.dispose();
    _listeningController.dispose();
    _speechToText.cancel();
    _flutterTts.stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: AppTheme.backgroundGradient,
        ),
        child: SafeArea(
          child: Column(
            children: [
              // Header
              Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    IconButton(
                      onPressed: () => context.pop(),
                      icon: Icon(Icons.arrow_back_rounded, color: AppTheme.textPrimary, size: 24),
                    ),
                    Expanded(
                      child: Column(
                        children: [
                          Text(
                            'सूनो साथी',
                            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                          Text(
                            _isListening ? 'सुन रहा हूँ...' : (_isSpeaking ? 'बोल रहा हूँ...' : 'तैयार'),
                            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                              color: _isListening ? AppTheme.primaryOrange : AppTheme.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    PopupMenuButton<String>(
                      icon: Icon(Icons.more_vert_rounded, color: AppTheme.textPrimary),
                      onSelected: (value) {
                        if (value == 'clear') {
                          setState(() => _messages.clear());
                        } else if (value == 'language') {
                          context.push('/settings');
                        }
                      },
                      itemBuilder: (context) => [
                        PopupMenuItem(value: 'clear', child: Text('वार्तालाप साफ़ करें')),
                        PopupMenuItem(value: 'language', child: Text('भाषा बदलें')),
                      ],
                    ),
                  ],
                ),
              ).animate().fadeIn().slideY(begin: -0.2),

              // Conversation History
              Expanded(
                child: ListView.builder(
                  reverse: true,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  itemCount: _messages.length,
                  itemBuilder: (context, index) {
                    final message = _messages[_messages.length - 1 - index];
                    return _MessageBubble(message: message)
                        .animate()
                        .fadeIn(delay: (index * 50).ms)
                        .slideY(begin: 0.2);
                  },
                ),
              ),

              // Recognized Text (while listening)
              if (_isListening && _recognizedText.isNotEmpty)
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  decoration: BoxDecoration(
                    color: AppTheme.primaryOrange.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppTheme.primaryOrange.withOpacity(0.3)),
                  ),
                  child: Text(
                    _recognizedText,
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: AppTheme.primaryOrangeDark,
                      fontStyle: FontStyle.italic,
                    ),
                  ),
                ).animate().fadeIn().shimmer(),

              // Main Microphone Button
              Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    // Animated Microphone
                    GestureDetector(
                      onTap: _onMicTap,
                      child: Stack(
                        alignment: Alignment.center,
                        children: [
                          // Pulse rings when listening
                          if (_isListening) ...[
                            AnimatedBuilder(
                              animation: _pulseController,
                              builder: (context, child) {
                                return CustomPaint(
                                  size: Size(200, 200),
                                  painter: _PulsePainter(
                                    progress: _pulseController.value,
                                    color: AppTheme.primaryOrange,
                                  ),
                                );
                              },
                            ),
                            AnimatedBuilder(
                              animation: _waveController,
                              builder: (context, child) {
                                return CustomPaint(
                                  size: Size(240, 240),
                                  painter: _WavePainter(
                                    progress: _waveController.value,
                                    color: AppTheme.primaryOrange,
                                  ),
                                );
                              },
                            ),
                          ],

                          // Main Button
                          AnimatedContainer(
                            duration: AppConstants.mediumAnimation,
                            width: 140,
                            height: 140,
                            decoration: BoxDecoration(
                              gradient: _isListening
                                  ? LinearGradient(
                                      colors: [AppTheme.errorRed, AppTheme.errorRed.withOpacity(0.8)],
                                    )
                                  : AppTheme.primaryGradient,
                              shape: BoxShape.circle,
                              boxShadow: [
                                BoxShadow(
                                  color: (_isListening ? AppTheme.errorRed : AppTheme.primaryOrange)
                                      .withOpacity(0.4),
                                  blurRadius: _isListening ? 40 : 30,
                                  offset: const Offset(0, 8),
                                  spreadRadius: _isListening ? 8 : 4,
                                ),
                              ],
                            ),
                            child: Center(
                              child: AnimatedSwitcher(
                                duration: AppConstants.shortAnimation,
                                child: Icon(
                                  _isListening ? Icons.mic_rounded : Icons.mic_none_rounded,
                                  key: ValueKey(_isListening),
                                  color: Colors.white,
                                  size: 56,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: 16),

                    // Status Text
                    AnimatedSwitcher(
                      duration: AppConstants.shortAnimation,
                      child: Text(
                        _isListening
                            ? 'बोलिए...'
                            : _isSpeaking
                                ? 'बोल रहा हूँ...'
                                : 'माइक्रोफोन दबाकर बोलें',
                        key: ValueKey(_isListening.toString() + _isSpeaking.toString()),
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: _isListening ? AppTheme.primaryOrange : AppTheme.textSecondary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),

                    const SizedBox(height: 24),

                    // Text Input Fallback
                    Container(
                      decoration: BoxDecoration(
                        color: AppTheme.surfaceWhite,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppTheme.dividerColor),
                      ),
                      child: TextField(
                        onSubmitted: _onTextInput,
                        decoration: InputDecoration(
                          hintText: 'या यहाँ टाइप करें...',
                          prefixIcon: Icon(Icons.keyboard_rounded, color: AppTheme.textHint),
                          suffixIcon: IconButton(
                            icon: Icon(Icons.send_rounded, color: AppTheme.primaryOrange),
                            onPressed: () {},
                          ),
                          border: InputBorder.none,
                          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                        ),
                      ),
                    ),

                    const SizedBox(height: 8),

                    // Language Indicator
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.language_rounded, size: 16, color: AppTheme.textHint),
                        const SizedBox(width: 4),
                        Text(
                          AppConstants.languageNames[_currentLanguage] ?? 'Hindi',
                          style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppTheme.textHint,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class ConversationMessage {
  final String text;
  final bool isUser;
  final DateTime timestamp;
  final String? action;
  final Map<String, dynamic>? actionData;

  ConversationMessage({
    required this.text,
    required this.isUser,
    required this.timestamp,
    this.action,
    this.actionData,
  });
}

class AIResponse {
  final String text;
  final bool shouldListen;
  final String? action;
  final Map<String, dynamic>? actionData;

  AIResponse({
    required this.text,
    this.shouldListen = true,
    this.action,
    this.actionData,
  });
}

class _MessageBubble extends StatelessWidget {
  final ConversationMessage message;

  const _MessageBubble({required this.message});

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: message.isUser ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 4),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        constraints: BoxConstraints(
          maxWidth: MediaQuery.of(context).size.width * 0.75,
        ),
        decoration: BoxDecoration(
          gradient: message.isUser
              ? AppTheme.primaryGradient
              : LinearGradient(
                  colors: [AppTheme.surfaceWhite, AppTheme.secondaryCream],
                ),
          borderRadius: BorderRadius.only(
            topLeft: Radius.circular(message.isUser ? 20 : 4),
            topRight: Radius.circular(message.isUser ? 4 : 20),
            bottomLeft: const Radius.circular(20),
            bottomRight: const Radius.circular(20),
          ),
          boxShadow: AppTheme.cardShadow,
          border: message.isUser ? null : Border.all(color: AppTheme.dividerColor),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              message.text,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: message.isUser ? Colors.white : AppTheme.textPrimary,
                height: 1.5,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              '${message.timestamp.hour.toString().padLeft(2, '0')}:${message.timestamp.minute.toString().padLeft(2, '0')}',
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: message.isUser ? Colors.white.withOpacity(0.7) : AppTheme.textHint,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PulsePainter extends CustomPainter {
  final double progress;
  final Color color;

  _PulsePainter({required this.progress, required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final maxRadius = size.width / 2;

    for (int i = 0; i < 3; i++) {
      final radius = maxRadius * (0.3 + 0.7 * ((progress + i / 3) % 1));
      final opacity = (1 - (progress + i / 3) % 1) * 0.3;

      final paint = Paint()
        ..color = color.withOpacity(opacity)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2;

      canvas.drawCircle(center, radius, paint);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => true;
}

class _WavePainter extends CustomPainter {
  final double progress;
  final Color color;

  _WavePainter({required this.progress, required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final maxRadius = size.width / 2;

    final paint = Paint()
      ..color = color.withOpacity(0.15)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;

    final path = Path();
    for (double angle = 0; angle < 2 * 3.14159; angle += 0.1) {
      final radius = maxRadius * (0.7 + 0.3 * sin(angle * 6 + progress * 2 * 3.14159));
      final x = center.x + radius * cos(angle);
      final y = center.y + radius * sin(angle);
      if (angle == 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
      }
    }
    path.close();
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => true;
}