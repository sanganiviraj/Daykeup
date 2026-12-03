import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  KnifeThrowerGame,
  AirHockeyGame,
  StackTowerGame,
  CurvePongGame,
  BowlingGame,
} from '../app/components';

describe('Dopamine Mini-Games', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('KnifeThrowerGame', () => {
    it('renders cleanly and mounts WebView engine', () => {
      let tree: ReactTestRenderer.ReactTestRenderer | undefined;
      ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(
          <KnifeThrowerGame totalKnives={7} initialKnivesCount={0} />,
        );
      });

      expect(tree).toBeDefined();

      ReactTestRenderer.act(() => {
        tree?.unmount();
      });
    });
  });

  describe('AirHockeyGame', () => {
    it('renders cleanly and mounts WebView engine', () => {
      let tree: ReactTestRenderer.ReactTestRenderer | undefined;
      ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(<AirHockeyGame targetScore={2} />);
      });

      expect(tree).toBeDefined();

      ReactTestRenderer.act(() => {
        tree?.unmount();
      });
    });
  });

  describe('StackTowerGame', () => {
    it('renders cleanly and mounts WebView engine', () => {
      let tree: ReactTestRenderer.ReactTestRenderer | undefined;
      ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(<StackTowerGame targetHeight={10} />);
      });

      expect(tree).toBeDefined();

      ReactTestRenderer.act(() => {
        tree?.unmount();
      });
    });
  });

  describe('CurvePongGame', () => {
    it('renders cleanly and mounts WebView engine', () => {
      let tree: ReactTestRenderer.ReactTestRenderer | undefined;
      ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(<CurvePongGame targetScore={2} />);
      });

      expect(tree).toBeDefined();

      ReactTestRenderer.act(() => {
        tree?.unmount();
      });
    });
  });

  describe('BowlingGame', () => {
    it('renders cleanly, mounts WebView engine, and handles stage clear in alarm and practice modes', () => {
      const onSuccess = jest.fn();
      let alarmTree: ReactTestRenderer.ReactTestRenderer | undefined;
      ReactTestRenderer.act(() => {
        alarmTree = ReactTestRenderer.create(
          <BowlingGame
            mode="pins"
            targetValue={10}
            isAlarmMode={true}
            onSuccess={onSuccess}
          />,
        );
      });

      expect(alarmTree).toBeDefined();
      const alarmWebView = alarmTree!.root.findByProps({ testID: 'mock-webview' });
      ReactTestRenderer.act(() => {
        alarmWebView.props.onMessage({
          nativeEvent: {
            data: JSON.stringify({ type: 'STAGE_CLEAR', score: 20, strikes: 1, pins: 10 }),
          },
        });
      });
      expect(onSuccess).toHaveBeenCalledWith({ score: 20, strikes: 1, pins: 10 });

      ReactTestRenderer.act(() => {
        alarmTree?.unmount();
      });

      let practiceTree: ReactTestRenderer.ReactTestRenderer | undefined;
      ReactTestRenderer.act(() => {
        practiceTree = ReactTestRenderer.create(
          <BowlingGame mode="frames" targetValue={5} onExit={jest.fn()} />,
        );
      });

      const practiceWebView = practiceTree!.root.findByProps({ testID: 'mock-webview' });
      ReactTestRenderer.act(() => {
        practiceWebView.props.onMessage({
          nativeEvent: {
            data: JSON.stringify({ type: 'STAGE_CLEAR', score: 75, strikes: 2, pins: 38 }),
          },
        });
      });
      expect(practiceTree!.root.findByProps({ testID: 'bowling-play-again' })).toBeDefined();
      expect(practiceTree!.root.findByProps({ testID: 'bowling-exit' })).toBeDefined();

      ReactTestRenderer.act(() => {
        practiceTree?.unmount();
      });
    });
  });
});
