using LearningEnglish.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace LearningEnglish.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<ToeicTopic> ToeicTopics => Set<ToeicTopic>();
    public DbSet<ToeicWord> ToeicWords => Set<ToeicWord>();
    public DbSet<G11Unit> G11Units => Set<G11Unit>();
    public DbSet<G11Vocab> G11VocabItems => Set<G11Vocab>();
    public DbSet<G11ScrambleSentence> G11ScrambleSentences => Set<G11ScrambleSentence>();
    public DbSet<G11QuizItem> G11QuizItems => Set<G11QuizItem>();
    public DbSet<UserWordProgress> UserWordProgresses => Set<UserWordProgress>();
    public DbSet<UserProfileStat> UserProfileStats => Set<UserProfileStat>();
    public DbSet<GameSession> GameSessions => Set<GameSession>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<ToeicTopic>(entity =>
        {
            entity.ToTable("toeic_topics");
            entity.HasKey(e => e.Key);
            entity.Property(e => e.Key).HasColumnName("topic_key").HasMaxLength(64);
            entity.Property(e => e.Label).HasColumnName("label").HasMaxLength(150).IsRequired();
            entity.Property(e => e.Icon).HasColumnName("icon").HasMaxLength(16).IsRequired();
        });

        modelBuilder.Entity<ToeicWord>(entity =>
        {
            entity.ToTable("toeic_words");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id").HasMaxLength(64);
            entity.Property(e => e.En).HasColumnName("en").HasMaxLength(150).IsRequired();
            entity.Property(e => e.Phonetic).HasColumnName("phonetic").HasMaxLength(120);
            entity.Property(e => e.Pos).HasColumnName("pos").HasMaxLength(32);
            entity.Property(e => e.Vi).HasColumnName("vi").HasMaxLength(255).IsRequired();
            entity.Property(e => e.TopicKey).HasColumnName("topic_key").HasMaxLength(64).IsRequired();
            entity.Property(e => e.Level).HasColumnName("level").HasMaxLength(16).IsRequired();
            entity.Property(e => e.Example).HasColumnName("example").HasMaxLength(500);
            entity.Property(e => e.ExampleVi).HasColumnName("example_vi").HasMaxLength(500);

            entity.HasIndex(e => e.TopicKey);
            entity.HasIndex(e => e.Level);

            entity.HasOne(e => e.Topic)
                .WithMany(t => t.Words)
                .HasForeignKey(e => e.TopicKey)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<G11Unit>(entity =>
        {
            entity.ToTable("g11_units");
            entity.HasKey(e => e.Key);
            entity.Property(e => e.Key).HasColumnName("unit_key").HasMaxLength(64);
            entity.Property(e => e.Label).HasColumnName("label").HasMaxLength(200).IsRequired();
            entity.Property(e => e.ShortName).HasColumnName("short_name").HasMaxLength(64).IsRequired();
            entity.Property(e => e.ViTitle).HasColumnName("vi_title").HasMaxLength(200).IsRequired();
            entity.Property(e => e.Icon).HasColumnName("icon").HasMaxLength(16).IsRequired();
            entity.Property(e => e.GrammarLabel).HasColumnName("grammar_label").HasMaxLength(255).IsRequired();
            entity.Property(e => e.Formula).HasColumnName("formula").HasMaxLength(500);
            entity.Property(e => e.Tip).HasColumnName("tip").HasMaxLength(1000);
        });

        modelBuilder.Entity<G11Vocab>(entity =>
        {
            entity.ToTable("g11_vocab");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id").HasMaxLength(64);
            entity.Property(e => e.UnitKey).HasColumnName("unit_key").HasMaxLength(64).IsRequired();
            entity.Property(e => e.En).HasColumnName("en").HasMaxLength(150).IsRequired();
            entity.Property(e => e.Phonetic).HasColumnName("phonetic").HasMaxLength(120);
            entity.Property(e => e.Pos).HasColumnName("pos").HasMaxLength(32);
            entity.Property(e => e.Vi).HasColumnName("vi").HasMaxLength(255).IsRequired();
            entity.Property(e => e.Level).HasColumnName("level").HasMaxLength(32).IsRequired();
            entity.Property(e => e.Example).HasColumnName("example").HasMaxLength(500);
            entity.Property(e => e.ExampleVi).HasColumnName("example_vi").HasMaxLength(500);

            entity.HasIndex(e => e.UnitKey);
            entity.HasIndex(e => e.Level);

            entity.HasOne(e => e.Unit)
                .WithMany(u => u.VocabItems)
                .HasForeignKey(e => e.UnitKey)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<G11ScrambleSentence>(entity =>
        {
            entity.ToTable("g11_scramble_sentences");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id").ValueGeneratedOnAdd();
            entity.Property(e => e.UnitKey).HasColumnName("unit_key").HasMaxLength(64).IsRequired();
            entity.Property(e => e.Level).HasColumnName("level").HasMaxLength(32).IsRequired();
            entity.Property(e => e.Vi).HasColumnName("vi").HasMaxLength(500).IsRequired();
            entity.Property(e => e.WordsJson).HasColumnName("words_json").HasColumnType("json").IsRequired();
            entity.Property(e => e.Explain).HasColumnName("explain").HasMaxLength(1000);

            entity.HasOne(e => e.Unit)
                .WithMany(u => u.ScrambleSentences)
                .HasForeignKey(e => e.UnitKey)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<G11QuizItem>(entity =>
        {
            entity.ToTable("g11_quiz_items");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id").ValueGeneratedOnAdd();
            entity.Property(e => e.UnitKey).HasColumnName("unit_key").HasMaxLength(64).IsRequired();
            entity.Property(e => e.Level).HasColumnName("level").HasMaxLength(32).IsRequired();
            entity.Property(e => e.Sentence).HasColumnName("sentence").HasMaxLength(500).IsRequired();
            entity.Property(e => e.OptionsJson).HasColumnName("options_json").HasColumnType("json").IsRequired();
            entity.Property(e => e.Answer).HasColumnName("answer").HasMaxLength(200).IsRequired();
            entity.Property(e => e.Explain).HasColumnName("explain").HasMaxLength(1000);

            entity.HasOne(e => e.Unit)
                .WithMany(u => u.QuizItems)
                .HasForeignKey(e => e.UnitKey)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<UserWordProgress>(entity =>
        {
            entity.ToTable("user_word_progress");
            entity.HasKey(e => e.WordId);
            entity.Property(e => e.WordId).HasColumnName("word_id").HasMaxLength(64);
            entity.Property(e => e.IsMastered).HasColumnName("is_mastered");
            entity.Property(e => e.IsWeak).HasColumnName("is_weak");
            entity.Property(e => e.UpdatedAtUtc).HasColumnName("updated_at_utc");
        });

        modelBuilder.Entity<UserProfileStat>(entity =>
        {
            entity.ToTable("user_profile_stats");
            entity.HasKey(e => e.ProfileKey);
            entity.Property(e => e.ProfileKey).HasColumnName("profile_key").HasMaxLength(64);
            entity.Property(e => e.BestToeicScore).HasColumnName("best_toeic_score");
            entity.Property(e => e.Grade11Score).HasColumnName("grade11_score");
            entity.Property(e => e.UpdatedAtUtc).HasColumnName("updated_at_utc");
        });

        modelBuilder.Entity<GameSession>(entity =>
        {
            entity.ToTable("game_sessions");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id").ValueGeneratedOnAdd();
            entity.Property(e => e.GameMode).HasColumnName("game_mode").HasMaxLength(32).IsRequired();
            entity.Property(e => e.Score).HasColumnName("score");
            entity.Property(e => e.AccuracyPercent).HasColumnName("accuracy_percent");
            entity.Property(e => e.MaxCombo).HasColumnName("max_combo");
            entity.Property(e => e.DurationSeconds).HasColumnName("duration_seconds");
            entity.Property(e => e.CompletedAtUtc).HasColumnName("completed_at_utc");
        });
    }
}
