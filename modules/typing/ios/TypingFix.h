#import <Foundation/Foundation.h>

/** See TypingFix.m. */
@interface TypingFix : NSObject
/** Whether the fix found what it needs inside React Native. If not, typing works as it always did. */
@property (class, nonatomic, readonly) BOOL isOn;
@end
