package com.example.catalogservice.service;

import com.example.catalogservice.client.ArtistInternalResponse;
import com.example.catalogservice.client.ArtistServiceClient;
import com.example.catalogservice.model.dto.response.AlbumResponse;
import com.example.catalogservice.model.dto.response.SongResponse;
import com.example.catalogservice.model.dto.response.TopResultResponse;
import com.example.catalogservice.model.dto.response.UnifiedSearchResponse;
import com.example.catalogservice.repository.AlbumRepository;
import com.example.catalogservice.repository.SongRepository;
import feign.FeignException;
import org.modelmapper.ModelMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class UnifiedSearchService {

    private static final Logger log = LoggerFactory.getLogger(UnifiedSearchService.class);

    private final SongRepository songRepository;
    private final AlbumRepository albumRepository;
    private final ArtistServiceClient artistServiceClient;
    private final ModelMapper modelMapper;

    public UnifiedSearchService(SongRepository songRepository,
                                AlbumRepository albumRepository,
                                ArtistServiceClient artistServiceClient,
                                ModelMapper modelMapper) {
        this.songRepository       = songRepository;
        this.albumRepository      = albumRepository;
        this.artistServiceClient  = artistServiceClient;
        this.modelMapper          = modelMapper;
    }

    @Transactional(readOnly = true)
    public UnifiedSearchResponse search(String keyword, int limit) {

        String cleanKeyword = (keyword != null) ? keyword.trim() : "";

        Pageable songPageable  = PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "playCount"));
        Pageable albumPageable = PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "likeCount"));

        List<SongResponse> songs = songRepository
                .findPublicSongs(cleanKeyword, null, songPageable)
                .stream()
                .map(s -> modelMapper.map(s, SongResponse.class))
                .collect(Collectors.toList());

        List<AlbumResponse> albums = albumRepository
                .findPublicAlbums(cleanKeyword, albumPageable)
                .stream()
                .map(a -> modelMapper.map(a, AlbumResponse.class))
                .collect(Collectors.toList());

        List<ArtistInternalResponse> artists = fetchArtistsSafely(cleanKeyword, limit);

        songs.sort(Comparator.comparingDouble(
                (SongResponse s) -> RelevanceScorer.scoreSong(s, cleanKeyword)).reversed());
        albums.sort(Comparator.comparingDouble(
                (AlbumResponse a) -> RelevanceScorer.scoreAlbum(a, cleanKeyword)).reversed());
        artists.sort(Comparator.comparingDouble(
                (ArtistInternalResponse a) -> RelevanceScorer.scoreArtist(a, cleanKeyword)).reversed());

        SongResponse           topSong   = songs.isEmpty()   ? null : songs.get(0);
        AlbumResponse          topAlbum  = albums.isEmpty()  ? null : albums.get(0);
        ArtistInternalResponse topArtist = artists.isEmpty() ? null : artists.get(0);

        TopResultResponse topResult = RelevanceScorer.selectTopResult(topSong, topAlbum, topArtist, cleanKeyword);

        return UnifiedSearchResponse.builder()
                .topResult(topResult)
                .songs(songs)
                .albums(albums)
                .artists(artists)
                .build();
    }


    private List<ArtistInternalResponse> fetchArtistsSafely(String keyword, int limit) {
        if (keyword.isBlank()) {
            return Collections.emptyList();
        }
        try {
            List<ArtistInternalResponse> result = artistServiceClient.searchArtists(keyword, limit);
            return result != null ? result : Collections.emptyList();
        } catch (FeignException e) {
            log.warn("[UnifiedSearch] Artists Service trả về lỗi khi tìm kiếm keyword='{}': {} - {}",
                    keyword, e.status(), e.getMessage());
            return Collections.emptyList();
        } catch (Exception e) {
            log.warn("[UnifiedSearch] Không thể kết nối tới Artists Service khi tìm kiếm keyword='{}': {}",
                    keyword, e.getMessage());
            return Collections.emptyList();
        }
    }
}
