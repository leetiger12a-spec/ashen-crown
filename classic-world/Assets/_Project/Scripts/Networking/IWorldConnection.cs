using System.Collections.Generic;
using ClassicWorld.Shared;

namespace ClassicWorld.Networking
{
    /// <summary>
    /// 클라이언트가 월드와 대화하는 유일한 통로. 클라이언트는 요청만 보내고, 결과(상태·이벤트)는 받기만 한다.
    /// Phase 1: LocalWorldConnection(같은 기기 안의 시뮬레이션). Phase 3: 같은 인터페이스로 실제 서버 연결.
    /// </summary>
    public interface IWorldConnection
    {
        int PlayerId { get; }
        TileMapData Map { get; }
        IEnumerable<Entity> Entities { get; }   // 서버가 보낸 상태(읽기 전용으로만 쓸 것)
        void SendMove(Vec2 worldDir);
        void SendAttack(int targetId);
        void Update(float dt);
        List<SimEvent> PollEvents();
    }

    public sealed class LocalWorldConnection : IWorldConnection
    {
        private readonly WorldSim sim;
        public int PlayerId { get; }
        public TileMapData Map => sim.Map;
        public IEnumerable<Entity> Entities => sim.Entities.Values;

        public LocalWorldConnection(WorldSim sim, int playerId) { this.sim = sim; PlayerId = playerId; }
        public void SendMove(Vec2 worldDir) => sim.CmdMove(PlayerId, worldDir);
        public void SendAttack(int targetId) => sim.CmdAttack(PlayerId, targetId);
        public void Update(float dt) => sim.Advance(dt);
        public List<SimEvent> PollEvents() => sim.DrainEvents();
    }
}
