import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { formatDateOnly, parseDateOnly, toDateOnly, todayDateOnly } from '@/lib/dates';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as React from 'react';
import { Platform, View } from 'react-native';

/**
 * A 'YYYY-MM-DD' date with a native picker that stops at the user's local today.
 * Pass `optional` to allow no date (null): it shows `placeholder` and a Clear button.
 * On web (no native picker) it just shows the value.
 */
export function DateField({
  value,
  onChange,
  optional = false,
  placeholder = 'Set date',
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  optional?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const label = !value ? placeholder : value === todayDateOnly() ? 'Today' : formatDateOnly(value);

  if (Platform.OS === 'web') {
    return <Text className="text-muted-foreground">{label}</Text>;
  }

  return (
    <View className="gap-1.5">
      <View className="flex-row items-center gap-2">
        <Button variant="outline" size="sm" onPress={() => setOpen((v) => !v)}>
          <Text>{label}</Text>
        </Button>
        {optional && value ? (
          <Button
            variant="ghost"
            size="sm"
            onPress={() => {
              onChange(null);
              setOpen(false);
            }}>
            <Text>Clear</Text>
          </Button>
        ) : null}
      </View>
      {open ? (
        <View>
          <DateTimePicker
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            value={value ? parseDateOnly(value) : new Date()}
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
