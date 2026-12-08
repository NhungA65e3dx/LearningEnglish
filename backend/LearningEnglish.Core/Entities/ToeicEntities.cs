namespace LearningEnglish.Core.Entities;

public class ToeicTopic
{
    public string Key { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string Icon { get; set; } = string.Empty;

    public ICollection<ToeicWord> Words { get; set; } = new List<ToeicWord>();
}

public class ToeicWord
{
    public string Id { get; set; } = string.Empty;
    public string En { get; set; } = string.Empty;
    public string Phonetic { get; set; } = string.Empty;
    public string Pos { get; set; } = string.Empty;
    public string Vi { get; set; } = string.Empty;
    public string TopicKey { get; set; } = string.Empty;
    public string Level { get; set; } = "450+";
    public string Example { get; set; } = string.Empty;
    public string ExampleVi { get; set; } = string.Empty;

    public ToeicTopic? Topic { get; set; }
}
