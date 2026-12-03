import React, { FC, memo } from 'react';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CustomHeader, SafeAreaContainer } from '../../components';
import BowlingGame from '../../components/games/bowling/BowlingGame';
import { gamesString } from '../../constants';
import { RootStackParamList } from '../../types';

type BowlingGameNavProp = NativeStackNavigationProp<RootStackParamList>;
type BowlingGameRouteProp = RouteProp<RootStackParamList, 'BowlingGameScreen'>;

const BowlingGameScreen: FC = () => {
  const navigation = useNavigation<BowlingGameNavProp>();
  const route = useRoute<BowlingGameRouteProp>();
  const isWakeUp = Boolean(route.params?.isWakeUpChallenge);

  return (
    <SafeAreaContainer edges={['top', 'left', 'right', 'bottom']}>
      {!isWakeUp && (
        <CustomHeader
          title={gamesString.bowlingCardTitle}
          showBack={true}
          onBackPress={() => navigation.goBack()}
        />
      )}

      <BowlingGame
        mode="frames"
        targetValue={5}
        isAlarmMode={isWakeUp}
        onExit={() => navigation.goBack()}
      />
    </SafeAreaContainer>
  );
};

export default memo(BowlingGameScreen);
