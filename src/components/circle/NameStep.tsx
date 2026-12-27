import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { getCircle } from '../../lib/circle';
import { SceneButton } from '../Scene';
import { NightPage } from './parts';
import { TypeBox } from '../TypeBox';

/** "What’s your first name?" It's what everyone else sees, on their map and in their invite. */
export function NameStep(props: {
  lead: string;
  onBack: () => void;
  onDone: (name: string) => void;
}) {
  const [name, setName] = useState(getCircle().name);
  const good = !!name.trim();
  const done = () => good && props.onDone(name.trim());
  return (
    <NightPage
      title={'What’s your\nfirst name?'}
      lead={props.lead}
      onBack={props.onBack}
      footer={<SceneButton label="Next" disabled={!good} onPress={done} />}
    >
      <TypeBox
        value={name}
        onChangeText={setName}
        autoFocus
        maxLength={24}
        placeholder="Your first name"
        placeholderTextColor="#4A5B54"
        textContentType="givenName"
        autoComplete="name-given"
        autoCorrect={false}
        returnKeyType="next"
        onSubmitEditing={done}
        accessibilityLabel="Your first name"
        style={s.box}
      />
    </NightPage>
  );
}

const s = StyleSheet.create({
  box: {
    height: 62,
    borderRadius: 20,
    marginTop: 14,
    paddingHorizontal: 20,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    color: '#0B1A15',
    backgroundColor: '#FFFFFF',
  },
});
