// React Native (0.88) can lose a letter when the phone is busy, most often right after the first one.
//
// Every letter typed is sent to React Native, which hands the same text back to the box a moment
// later, in its own styling. Writing that takes iOS long enough for another letter to go in
// meanwhile, and the write then puts the older copy back: "someone" turns into "smeone".
//
// So when the text handed back is just the copy the box itself sent last, it isn't written. Text
// the app really wants there (an emptied box after Send) is never the box's own last copy. A
// one-line box gets new colors and sizes by itself; a taller one doesn't, so there the write is
// only skipped when the box already holds something newer.
//
// Check this again when React Native is updated: it may be fixed there, or the names may change.
#import "TypingFix.h"
#import <UIKit/UIKit.h>
#import <objc/runtime.h>

static BOOL gOn = NO;

@implementation TypingFix

+ (BOOL)isOn
{
  return gOn;
}

+ (void)load
{
  Class box = NSClassFromString(@"RCTTextInputComponentView");
  SEL write = NSSelectorFromString(@"_setAttributedString:");
  Method method = box ? class_getInstanceMethod(box, write) : NULL;
  Ivar lastSent = box ? class_getInstanceVariable(box, "_lastStringStateWasUpdatedWith") : NULL;
  Ivar field = box ? class_getInstanceVariable(box, "_backedTextInputView") : NULL;
  if (!method || !lastSent || !field) {
    return;
  }

  void (*original)(id, SEL, NSAttributedString *) =
      (void (*)(id, SEL, NSAttributedString *))method_getImplementation(method);
  method_setImplementation(method, imp_implementationWithBlock(^(id view, NSAttributedString *text) {
    NSAttributedString *sent = object_getIvar(view, lastSent);
    id input = object_getIvar(view, field);
    if (text && sent && [input isFirstResponder] && [text.string isEqualToString:sent.string]) {
      NSString *now = [input attributedText].string ?: @"";
      if ([input isKindOfClass:[UITextField class]] || ![now isEqualToString:sent.string]) {
        return;
      }
    }
    original(view, write, text);
  }));
  gOn = YES;
}

@end
