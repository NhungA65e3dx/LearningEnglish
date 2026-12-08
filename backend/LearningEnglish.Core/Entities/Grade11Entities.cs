namespace LearningEnglish.Core.Entities;

public class G11Unit
{
    public string Key { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string ShortName { get; set; } = string.Empty;
    public string ViTitle { get; set; } = string.Empty;
    public string Icon { get; set; } = string.Empty;
    public string GrammarLabel { get; set; } = string.Empty;
    public string Formula { get; set; } = string.Empty;
    public string Tip { get; set; } = string.Empty;

    public ICollection<G11Vocab> VocabItems { get; set; } = new List<G11Vocab>();
    public ICollection<G11ScrambleSentence> ScrambleSentences { get; set; } = new List<G11ScrambleSentence>();
    public ICollection<G11QuizItem> QuizItems { get; set; } = new List<G11QuizItem>();
}

public class G11Vocab
{
    public string Id { get; set; } = string.Empty;
    public string UnitKey { get; set; } = string.Empty;
    public string En { get; set; } = string.Empty;
    public string Phonetic { get; set; } = string.Empty;
    public string Pos { get; set; } = string.Empty;
    public string Vi { get; set; } = string.Empty;
    public string Level { get; set; } = "standard";
    public string Example { get; set; } = string.Empty;
    public string ExampleVi { get; set; } = string.Empty;

    public G11Unit? Unit { get; set; }
}

public class G11ScrambleSentence
{
    public int Id { get; set; }
    public string UnitKey { get; set; } = string.Empty;
    public string Level { get; set; } = "standard";
    public string Vi { get; set; } = string.Empty;
    public string WordsJson { get; set; } = "[]";
    public string Explain { get; set; } = string.Empty;

    public G11Unit? Unit { get; set; }
}

public class G11QuizItem
{
    public int Id { get; set; }
    public string UnitKey { get; set; } = string.Empty;
    public string Level { get; set; } = "standard";
    public string Sentence { get; set; } = string.Empty;
    public string OptionsJson { get; set; } = "[]";
    public string Answer { get; set; } = string.Empty;
    public string Explain { get; set; } = string.Empty;

    public G11Unit? Unit { get; set; }
}
