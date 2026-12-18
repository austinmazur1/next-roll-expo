import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { formatDateOnly, parseDateOnly, toDateOnly, todayDateOnly } from '@/lib/dates';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as React from 'react';
import { Platform, View } from 'react-native';

/**
 * A 'YYYY-MM-DD' date with a native picker that stops at the user's local today.
 * On web (no native picker) it just shows the value.
 */
export function DateField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const label = value === todayDateOnly() ? 'Today' : formatDateOnly(value);

  if (Platform.OS === 'web') {
    return <Text className="text-muted-foreground">{label}</Text>;
  }

  return (
    <View className="gap-1.5">
      <Button variant="outline" size="sm" className="self-start" onPress={() => setOpen((v) => !v)}>
        <Text>{label}</Text>
      </Button>
      {open ? (
        <View>
          <DateTimePicker
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            value={parseDateOnly(value)}
            maximumDate={new Date()}
            onChange={(event, date) => {
              // Android shows a dialog that closes itself; iOS stays inline until "Done".
              if (Platform.OS === 'android') setOpen(false);
              if (event.type === 'set' && date) onChange(toDateOnly(date));
            }}
          />
          {Platform.OS === 'ios' ? (
            <Button variant="ghost" size="sm" onPress={() => setOpen(false)}>
              <Text>Done</Text>
            </Button>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
