#import <React/RCTBridgeModule.h>
#import <LocalAuthentication/LocalAuthentication.h>
#import <UserNotifications/UserNotifications.h>
#import <PhotosUI/PhotosUI.h>
#import <CoreImage/CoreImage.h>
#import <React/RCTUtils.h>

// Picks one photo with the system photo picker (no photo-library permission needed)
// and returns the text of every QR code found in it.
@interface MMQrPhotoPicker : NSObject <PHPickerViewControllerDelegate>
@property(nonatomic, copy) RCTPromiseResolveBlock resolve;
@property(nonatomic, strong) MMQrPhotoPicker *keepAlive;
@end

@implementation MMQrPhotoPicker

+ (NSArray<NSString *> *)codesInImage:(UIImage *)image
{
  CIImage *ci = image.CIImage ?: (image.CGImage ? [CIImage imageWithCGImage:image.CGImage] : nil);
  if (!ci) {
    return @[];
  }
  CIDetector *detector = [CIDetector detectorOfType:CIDetectorTypeQRCode
                                            context:nil
                                            options:@{CIDetectorAccuracy : CIDetectorAccuracyHigh}];
  NSMutableArray<NSString *> *out = [NSMutableArray array];
  for (CIFeature *f in [detector featuresInImage:ci]) {
    if ([f isKindOfClass:[CIQRCodeFeature class]]) {
      NSString *msg = ((CIQRCodeFeature *)f).messageString;
      if (msg.length) {
        [out addObject:msg];
      }
    }
  }
  return out;
}

- (void)picker:(PHPickerViewController *)picker didFinishPicking:(NSArray<PHPickerResult *> *)results
{
  [picker dismissViewControllerAnimated:YES completion:nil];
  RCTPromiseResolveBlock resolve = self.resolve;
  self.keepAlive = nil;
  NSItemProvider *provider = results.firstObject.itemProvider;
  if (!provider || ![provider canLoadObjectOfClass:[UIImage class]]) {
    resolve([NSNull null]); // cancelled
    return;
  }
  [provider loadObjectOfClass:[UIImage class]
            completionHandler:^(id<NSItemProviderReading> object, NSError *error) {
              UIImage *image = [object isKindOfClass:[UIImage class]] ? (UIImage *)object : nil;
              resolve(image ? [MMQrPhotoPicker codesInImage:image] : @[]);
            }];
}

@end

// Picks one photo, centre-crops it to a square and returns a square JPEG data URI (at most the given size)
// (used as a custom category image). Resolves null when cancelled.
@interface MMImagePicker : NSObject <PHPickerViewControllerDelegate>
@property(nonatomic, copy) RCTPromiseResolveBlock resolve;
@property(nonatomic, assign) CGFloat side;
@property(nonatomic, strong) MMImagePicker *keepAlive;
@end

@implementation MMImagePicker

- (void)picker:(PHPickerViewController *)picker didFinishPicking:(NSArray<PHPickerResult *> *)results
{
  [picker dismissViewControllerAnimated:YES completion:nil];
  RCTPromiseResolveBlock resolve = self.resolve;
  CGFloat maxSide = self.side;
  self.keepAlive = nil;
  NSItemProvider *provider = results.firstObject.itemProvider;
  if (!provider || ![provider canLoadObjectOfClass:[UIImage class]]) {
    resolve([NSNull null]);
    return;
  }
  [provider loadObjectOfClass:[UIImage class]
            completionHandler:^(id<NSItemProviderReading> object, NSError *error) {
              UIImage *image = [object isKindOfClass:[UIImage class]] ? (UIImage *)object : nil;
              if (!image || image.size.width <= 0 || image.size.height <= 0) {
                resolve([NSNull null]);
                return;
              }
              CGFloat crop = MIN(image.size.width, image.size.height);
              CGFloat side = MIN(maxSide, crop); // scale down only, never up
              CGRect drawRect = CGRectMake(-(image.size.width - crop) / 2 * side / crop,
                                           -(image.size.height - crop) / 2 * side / crop,
                                           image.size.width * side / crop,
                                           image.size.height * side / crop);
              UIGraphicsImageRendererFormat *fmt = [UIGraphicsImageRendererFormat defaultFormat];
              fmt.scale = 1;
              UIGraphicsImageRenderer *r =
                  [[UIGraphicsImageRenderer alloc] initWithSize:CGSizeMake(side, side) format:fmt];
              UIImage *small = [r imageWithActions:^(UIGraphicsImageRendererContext *ctx) {
                [image drawInRect:drawRect];
              }];
              NSData *jpg = UIImageJPEGRepresentation(small, 0.8);
              resolve(jpg ? [@"data:image/jpeg;base64,"
                                stringByAppendingString:[jpg base64EncodedStringWithOptions:0]]
                          : [NSNull null]);
            }];
}

@end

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

RCT_EXPORT_METHOD(pickQrFromPhotos
                  : (RCTPromiseResolveBlock)resolve rejecter
                  : (RCTPromiseRejectBlock)reject)
{
  dispatch_async(dispatch_get_main_queue(), ^{
    PHPickerConfiguration *config = [PHPickerConfiguration new];
    config.filter = [PHPickerFilter imagesFilter];
    config.selectionLimit = 1;
    PHPickerViewController *picker = [[PHPickerViewController alloc] initWithConfiguration:config];
    MMQrPhotoPicker *delegate = [MMQrPhotoPicker new];
    delegate.resolve = resolve;
    delegate.keepAlive = delegate;
    picker.delegate = delegate;
    UIViewController *top = RCTPresentedViewController();
    if (!top) {
      reject(@"no_view", @"Nothing to present the photo picker from", nil);
      return;
    }
    [top presentViewController:picker animated:YES completion:nil];
  });
}

RCT_EXPORT_METHOD(pickImageFromPhotos
                  : (double)side resolver
                  : (RCTPromiseResolveBlock)resolve rejecter
                  : (RCTPromiseRejectBlock)reject)
{
  dispatch_async(dispatch_get_main_queue(), ^{
    PHPickerConfiguration *config = [PHPickerConfiguration new];
    config.filter = [PHPickerFilter imagesFilter];
    config.selectionLimit = 1;
    PHPickerViewController *picker = [[PHPickerViewController alloc] initWithConfiguration:config];
    MMImagePicker *delegate = [MMImagePicker new];
    delegate.resolve = resolve;
    delegate.side = side > 0 ? side : 512;
    delegate.keepAlive = delegate;
    picker.delegate = delegate;
    UIViewController *top = RCTPresentedViewController();
    if (!top) {
      reject(@"no_view", @"Nothing to present the photo picker from", nil);
      return;
    }
    [top presentViewController:picker animated:YES completion:nil];
  });
}

RCT_EXPORT_METHOD(cancelDailyReminder
                  : (RCTPromiseResolveBlock)resolve rejecter
                  : (RCTPromiseRejectBlock)reject)
{
  [[UNUserNotificationCenter currentNotificationCenter] removePendingNotificationRequestsWithIdentifiers:@[ @"mm.daily" ]];
  resolve(nil);
}

@end
