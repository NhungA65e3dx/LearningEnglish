namespace LearningEnglish.Core.DTOs;

public record ToeicTopicDto(string Key, string Label, string Icon);

public record ToeicWordDto(
    string Id,
    string En,
    string Phonetic,
    string Pos,
    string Vi,
    string Topic,
    string Level,
    string Example,
    string ExampleVi
);

public record G11UnitDto(
    string Key,
    string Label,
    string Short,
    string ViTitle,
    string Icon,
    string GrammarLabel,
    string Formula,
    string Tip
);

public record G11VocabDto(
    string Id,
    string Unit,
    string En,
    string Phonetic,
    string Pos,
    string Vi,
    string Level,
    string Example,
    string ExampleVi
);

public record G11ScrambleDto(
    int Id,
    string Unit,
    string Level,
    string Vi,
    List<string> Words,
    string Explain
);

public record G11QuizDto(
    int Id,
    string Unit,
    string Level,
    string Sentence,
    List<string> Options,
    string Answer,
    string Explain
);

public record ProgressResponseDto(
    int BestScore,
    int Grade11Score,
    List<string> MasteredIds,
    List<string> WeakIds
);

public record SubmitRoundResultDto(
    string GameMode,
    int Score,
    int AccuracyPercent,
    int MaxCombo,
    int DurationSeconds,
    List<string> MasteredWordIds,
    List<string> MistakeWordIds
);

public record AddGrade11ScoreDto(int Points);
