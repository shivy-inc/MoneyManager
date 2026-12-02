#import <React/RCTBridgeModule.h>
#import <LocalAuthentication/LocalAuthentication.h>
#import <UserNotifications/UserNotifications.h>

// Face ID / device passcode check and one repeating daily local notification.
@interface MMDevice : NSObject <RCTBridgeModule>
@end

@implementation MMDevice

RCT_EXPORT_MODULE()

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

RCT_EXPORT_METHOD(canAuthenticate
                  : (RCTPromiseResolveBlock)resolve rejecter
                  : (RCTPromiseRejectBlock)reject)
{
  LAContext *context = [LAContext new];
  NSError *error = nil;
  resolve(@([context canEvaluatePolicy:LAPolicyDeviceOwnerAuthentication error:&error]));
}

RCT_EXPORT_METHOD(authenticate
                  : (NSString *)reason resolver
                  : (RCTPromiseResolveBlock)resolve rejecter
                  : (RCTPromiseRejectBlock)reject)
{
  LAContext *context = [LAContext new];
  [context evaluatePolicy:LAPolicyDeviceOwnerAuthentication
          localizedReason:reason
                    reply:^(BOOL success, NSError *error) {
                      resolve(@(success));
                    }];
}

RCT_EXPORT_METHOD(scheduleDailyReminder
                  : (double)hour minute
                  : (double)minute title
                  : (NSString *)title body
                  : (NSString *)body resolver
                  : (RCTPromiseResolveBlock)resolve rejecter
                  : (RCTPromiseRejectBlock)reject)
{
  UNUserNotificationCenter *center = [UNUserNotificationCenter currentNotificationCenter];
  [center requestAuthorizationWithOptions:(UNAuthorizationOptionAlert | UNAuthorizationOptionSound)
                        completionHandler:^(BOOL granted, NSError *error) {
                          if (!granted) {
                            resolve(@NO);
                            return;
                          }
                          [center removePendingNotificationRequestsWithIdentifiers:@[ @"mm.daily" ]];
                          UNMutableNotificationContent *content = [UNMutableNotificationContent new];
                          content.title = title;
                          content.body = body;
                          content.sound = [UNNotificationSound defaultSound];
                          NSDateComponents *when = [NSDateComponents new];
                          when.hour = (NSInteger)hour;
                          when.minute = (NSInteger)minute;
                          UNCalendarNotificationTrigger *trigger =
                              [UNCalendarNotificationTrigger triggerWithDateMatchingComponents:when repeats:YES];
                          UNNotificationRequest *request = [UNNotificationRequest requestWithIdentifier:@"mm.daily"
                                                                                                content:content
                                                                                                trigger:trigger];
                          [center addNotificationRequest:request
                                   withCompletionHandler:^(NSError *addError) {
                                     resolve(@(addError == nil));
                                   }];
                        }];
}

RCT_EXPORT_METHOD(cancelDailyReminder
                  : (RCTPromiseResolveBlock)resolve rejecter
                  : (RCTPromiseRejectBlock)reject)
{
  [[UNUserNotificationCenter currentNotificationCenter] removePendingNotificationRequestsWithIdentifiers:@[ @"mm.daily" ]];
  resolve(nil);
}

@end
