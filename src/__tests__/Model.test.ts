import { Model, watch } from '../Model';

class Counter extends Model {
    @watch
    accessor count = 0;
}

describe('Model notifications', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('batches watched changes and skips unrelated listeners', () => {
        const model = new Counter();
        const count = jest.fn();
        const other = jest.fn();
        model.addListener(count, new Set(['count']));
        model.addListener(other, new Set(['other']));

        model.count = 1;
        model.count = 2;
        expect(count).not.toHaveBeenCalled();
        jest.runOnlyPendingTimers();
        expect(count).toHaveBeenCalledTimes(1);
        expect(other).not.toHaveBeenCalled();

        model.count = 2;
        jest.runOnlyPendingTimers();
        expect(count).toHaveBeenCalledTimes(1);
    });

    it('delivers changes made by a listener in a separate flush', () => {
        const model = new Counter();
        const other = jest.fn();
        const count = jest.fn((_version: number) => model.notifyListeners('other'));
        model.addListener(count, new Set(['count']));
        model.addListener(other, new Set(['other']));

        model.count++;
        jest.runAllTimers();
        expect(count).toHaveBeenCalledTimes(1);
        expect(other).toHaveBeenCalledTimes(1);
        expect(other.mock.calls[0][0]).toBeGreaterThan(count.mock.calls[0][0]);
    });

    it('notifies all remaining listeners when no property is specified', () => {
        const model = new Counter();
        const removed = jest.fn();
        const remaining = jest.fn();
        model.addListener(removed);
        model.addListener(remaining, new Set(['count']));

        model.notifyListeners();
        model.removeListener(removed);
        jest.runOnlyPendingTimers();
        expect(removed).not.toHaveBeenCalled();
        expect(remaining).toHaveBeenCalledTimes(1);
    });
});
