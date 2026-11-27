import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/logger.dart';
import 'location_confirmation_screen.dart';

class ComplaintCategoryScreen extends ConsumerStatefulWidget {
  final String? preselectedCategoryId;

  const ComplaintCategoryScreen({super.key, this.preselectedCategoryId});

  @override
  ConsumerState<ComplaintCategoryScreen> createState() => _ComplaintCategoryScreenState();
}

class _ComplaintCategoryScreenState extends ConsumerState<ComplaintCategoryScreen> {
  String? _selectedCategoryId;
  String _currentLanguage = 'hi';

  @override
  void initState() {
    super.initState();
    _selectedCategoryId = widget.preselectedCategoryId;
    _loadLanguage();
  }

  Future<void> _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _currentLanguage = prefs.getString(AppConstants.keyPreferredLanguage) ?? 'hi';
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: AppTheme.backgroundGradient,
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Header
                Row(
                  children: [
                    IconButton(
                      onPressed: () => context.pop(),
                      icon: Icon(Icons.arrow_back_rounded, color: AppTheme.textPrimary, size: 24),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'समस्या चुनें',
                            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                          Text(
                            'Select Problem Type',
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: AppTheme.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ).animate().fadeIn().slideY(begin: -0.2),

                const SizedBox(height: 8),

                // Progress Indicator
                _ProgressIndicator(currentStep: 0).animate().fadeIn(delay: 100.ms),

                const SizedBox(height: 24),

                // Category Grid
                Expanded(
                  child: GridView.builder(
                    physics: const BouncingScrollPhysics(),
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      crossAxisSpacing: 16,
                      mainAxisSpacing: 16,
                      childAspectRatio: 1.0,
                    ),
                    itemCount: AppConstants.complaintCategories.length,
                    itemBuilder: (context, index) {
                      final category = AppConstants.complaintCategories[index];
                      final isSelected = _selectedCategoryId == category.id;
                      return _CategoryCard(
                        category: category,
                        isSelected: isSelected,
                        languageCode: _currentLanguage,
                        onTap: () {
                          setState(() => _selectedCategoryId = category.id);
                          // Navigate to next step after brief delay
                          Future.delayed(const Duration(milliseconds: 150), () {
                            if (mounted) {
                              context.push('/location-confirmation', extra: {
                                'categoryId': category.id,
                              });
                            }
                          });
                        },
                      ).animate().fadeIn(delay: (200 + index * 80).ms).scale(delay: (200 + index * 80).ms);
                    },
                  ),
                ),

                const SizedBox(height: 16),

                // Continue Button (if using manual selection)
                if (_selectedCategoryId != null)
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () {
                        final category = AppConstants.complaintCategories
                            .firstWhere((c) => c.id == _selectedCategoryId);
                        context.push('/location-confirmation', extra: {
                          'categoryId': category.id,
                        });
                      },
                      style: ElevatedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 18),
                      ),
                      child: Text(
                        'आगे बढ़ें',
                        style: Theme.of(context).textTheme.labelLarge?.copyWith(
                          color: Colors.white,
                          fontSize: 16,
                        ),
                      ),
                    ),
                  ).animate().fadeIn(delay: 500.ms).slideY(begin: 0.2),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _CategoryCard extends StatelessWidget {
  final ComplaintCategory category;
  final bool isSelected;
  final String languageCode;
  final VoidCallback onTap;

  const _CategoryCard({
    required this.category,
    required this.isSelected,
    required this.languageCode,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final localizedName = category.getLocalizedName(languageCode);
    final localizedDesc = category.getLocalizedDescription(languageCode);

    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: AppConstants.mediumAnimation,
        curve: Curves.easeInOutCubic,
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: AppTheme.surfaceWhite,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: isSelected ? category.color : AppTheme.dividerColor,
            width: isSelected ? 3 : 1.5,
          ),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: category.color.withOpacity(0.2),
                    blurRadius: 20,
                    offset: const Offset(0, 8),
                  ),
                ]
              : AppTheme.cardShadow,
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    category.color.withOpacity(isSelected ? 0.3 : 0.15),
                    category.color.withOpacity(isSelected ? 0.15 : 0.05),
                  ],
                ),
                borderRadius: BorderRadius.circular(18),
              ),
              child: Icon(
                _getCategoryIcon(category.id),
                color: category.color,
                size: 36,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              localizedName,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w700,
                color: AppTheme.textPrimary,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 4),
            Text(
              localizedDesc,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: AppTheme.textSecondary,
              ),
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
            if (isSelected) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                decoration: BoxDecoration(
                  color: category.color,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  'चुनें',
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  IconData _getCategoryIcon(String categoryId) {
    switch (categoryId) {
      case 'road_damage':
        return Icons.directions_rounded;
      case 'streetlight':
        return Icons.lightbulb_rounded;
      case 'water_supply':
        return Icons.water_drop_rounded;
      case 'garbage':
        return Icons.delete_rounded;
      default:
        return Icons.report_rounded;
    }
  }
}

class _ProgressIndicator extends StatelessWidget {
  final int currentStep;

  const _ProgressIndicator({required this.currentStep});

  @override
  Widget build(BuildContext context) {
    final steps = [
      {'label': 'समस्या', 'labelEn': 'Problem'},
      {'label': 'स्थान', 'labelEn': 'Location'},
      {'label': 'विवरण', 'labelEn': 'Details'},
      {'label': 'फोटो', 'labelEn': 'Photo'},
      {'label': 'समीक्षा', 'labelEn': 'Review'},
    ];

    return Row(
      children: steps.asMap().entries.map((entry) {
        final index = entry.key;
        final step = entry.value;
        final isActive = index <= currentStep;
        final isCurrent = index == currentStep;

        return Expanded(
          child: Row(
            children: [
              Expanded(
                child: Column(
                  children: [
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: isActive ? AppTheme.primaryOrange : AppTheme.dividerColor,
                        shape: BoxShape.circle,
                      ),
                      child: Center(
                        child: isActive
                            ? Icon(Icons.check_rounded, color: Colors.white, size: 16)
                            : Text(
                                '${index + 1}',
                                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                                  color: AppTheme.textHint,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      step['label']!,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: isActive ? AppTheme.primaryOrange : AppTheme.textHint,
                        fontWeight: isActive ? FontWeight.w600 : FontWeight.w400,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    Text(
                      step['labelEn']!,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: isActive ? AppTheme.primaryOrange.withOpacity(0.7) : AppTheme.textHint,
                        fontSize: 9,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
              if (index < steps.length - 1)
                Expanded(
                  child: Container(
                    height: 3,
                    margin: const EdgeInsets.only(bottom: 36),
                    decoration: BoxDecoration(
                      color: index < currentStep ? AppTheme.primaryOrange : AppTheme.dividerColor,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
            ],
          ),
        );
      }).toList(),
    );
  }
}