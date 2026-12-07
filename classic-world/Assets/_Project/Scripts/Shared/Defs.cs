using System.Collections.Generic;

namespace ClassicWorld.Shared
{
    /// <summary>몬스터 정의 (기획서 7장 필드). Phase 1 은 코드 표, 이후 ScriptableObject/JSON 으로 옮긴다.</summary>
    public sealed class MonsterDef
    {
        public string Id, Name;
        public int Level, MaxHp, Attack, Defense, Exp;
        public float MoveSpeed, AggroRange, AttackRange, AttackInterval, RespawnSeconds, Radius;
    }

    public sealed class ClassDef
    {
        public string Id, Name;
        public int MaxHp, MaxMp, Attack, Defense;
        public float MoveSpeed, AttackRange, AttackInterval, Radius;
    }

    public static class GameData
    {
        public static readonly Dictionary<string, MonsterDef> Monsters = new Dictionary<string, MonsterDef>
        {
            ["wolf"] = new MonsterDef { Id = "wolf", Name = "들개", Level = 2, MaxHp = 60, Attack = 9, Defense = 1, Exp = 12, MoveSpeed = 2.6f, AggroRange = 5f, AttackRange = 1.1f, AttackInterval = 1.4f, RespawnSeconds = 10f, Radius = .3f },
        };
        public static readonly Dictionary<string, ClassDef> Classes = new Dictionary<string, ClassDef>
        {
            ["knight"] = new ClassDef { Id = "knight", Name = "기사", MaxHp = 160, MaxMp = 20, Attack = 18, Defense = 4, MoveSpeed = 3.6f, AttackRange = 1.3f, AttackInterval = .8f, Radius = .28f },
        };
        /// <summary>레벨 n → n+1 필요 경험치</summary>
        public static int ExpToNext(int level) => 20 + level * level * 10;
    }
}
