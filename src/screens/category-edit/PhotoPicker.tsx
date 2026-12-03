import React, {useState} from 'react';
import {View} from 'react-native';
import {Button} from '~/components/Button';
import {IconTile, isImageIcon} from '~/components/IconTile';
import {Text} from '~/components/Text';
import {pickImageFromPhotos} from '~/utils/device';

/** Upload a picture to use instead of a named icon; shows the current one with a remove button. */
export function PhotoPicker({
  icon,
  color,
  onPick,
  onRemove,
}: {
  icon: string;
  color: string;
  onPick: (dataUri: string) => void;
  onRemove: () => void;
}): React.JSX.Element {
  const [error, setError] = useState<string | null>(null);
  const has = isImageIcon(icon);
  const choose = async () => {
    setError(null);
    try {
      const uri = await pickImageFromPhotos(512);
      if (uri) {
        onPick(uri);
      }
    } catch {
      setError('Could not open your photos.');
    }
  };
  return (
    <View style={{gap: 8}}>
      <Text variant="caption" color="ink2">
        Photo
      </Text>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        {has ? <IconTile icon={icon} color={color} size={44} /> : null}
        <Button
          label={has ? 'Change photo' : 'Upload photo'}
          kind="secondary"
          onPress={choose}
        />
        {has ? <Button label="Remove" kind="ghost" onPress={onRemove} /> : null}
      </View>
      {error ? (
        <Text variant="callout" color="redText" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
